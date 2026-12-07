(function () {
  "use strict";

  document.getElementById("app").innerHTML =
    '<div class="wrap">' +
      '<div id="aviso" class="aviso" hidden></div>' +
      '<header class="bar">' +
        '<h1>Réveillon na Chácara</h1>' +
        '<div class="pessoas">' +
          '<button type="button" class="step" id="menos" aria-label="Menos uma pessoa">\u2212</button>' +
          '<button type="button" id="n-pessoas" aria-label="Número de pessoas, tocar para digitar">25</button>' +
          '<button type="button" class="step" id="mais" aria-label="Mais uma pessoa">+</button>' +
          '<span class="rot">pessoas</span><span class="sep">\u00b7</span>' +
          '<span class="rot" id="por-pessoa"></span>' +
        '</div>' +
        '<div class="nums">' +
          '<button type="button" class="num ok" id="f-done" aria-pressed="false"><b id="n-done">\u2014</b><span>já comprei</span></button>' +
          '<button type="button" class="num" id="f-left" aria-pressed="false"><b id="n-left">\u2014</b><span>falta</span></button>' +
          '<div class="num"><b id="n-total">\u2014</b><span>previsto</span></div>' +
        '</div>' +
        '<div class="track"><i id="pbar"></i></div>' +
        '<div class="tabs" role="tablist">' +
          '<button type="button" role="tab" id="tab-comida" aria-selected="true">Comida e bebida</button>' +
          '<button type="button" role="tab" id="tab-deco" aria-selected="false">Decoração</button>' +
        '</div>' +
      '</header>' +
      '<main id="panels"></main>' +
      '<p id="vazio" class="empty" hidden>Nada aqui com esse filtro. Toque de novo em "já comprei" ou "falta" para ver a lista inteira.</p>' +
      '<section class="notes">' +
        '<h3>Lembretes</h3>' +
        '<ul>' +
          '<li>Toque no item para marcar; no valor para trocar o preço; no número de pessoas para recalcular tudo.</li>' +
          '<li>As quantidades e os preços são para 25 pessoas e se ajustam sozinhos quando você muda o número.</li>' +
          '<li>Nada de velas flutuantes na piscina \u2014 tem criança pequena.</li>' +
          '<li>Gelo é para comprar no dia, na região da chácara.</li>' +
          '<li>As pizzas são caseiras: a lista traz os insumos.</li>' +
          '<li>A costela leva umas 5 horas na brasa \u2014 acender cedo.</li>' +
          '<li>Preços de referência do Carrefour (dezembro/2026, sem CEP). Variam por região e por promoção.</li>' +
        '</ul>' +
        '<div class="actions">' +
          '<button type="button" class="ghost" id="reset">Desmarcar tudo</button>' +
          '<button type="button" class="ghost" id="reset-precos" hidden>Voltar aos preços sugeridos</button>' +
        '</div>' +
        '<div class="state" id="state"></div>' +
        '<div class="state" id="versao"></div>' +
      '</section>' +
    '</div>';


  /* =========================================================================
     CONFIGURAÇÃO do Firebase — já preenchida.
     Regras publicadas no Realtime Database:
       { "rules": { "listas": { "$sala": { ".read": true, ".write": true } } } }
     Quem tiver o endereço da SALA abaixo lê e grava nesta lista.
     ========================================================================= */
  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyCXCb62bqgZOdxcS7dN8O936qDMaUQZErM",
    authDomain: "reveillon-10711.firebaseapp.com",
    databaseURL: "https://reveillon-10711-default-rtdb.firebaseio.com",
    projectId: "reveillon-10711",
    storageBucket: "reveillon-10711.firebasestorage.app",
    messagingSenderId: "926157358931",
    appId: "1:926157358931:web:a5c4541f42ca3d9f1083a6"
  };

  var SALA = "reveillon-2027-chacara-x7k2";
  // Subir este número descarta os preços editados à mão e volta aos do app.
  var PRECOS_VER = 2;
  var PESSOAS_BASE = 25;
  /* ===================================================================== */

  // [id, nome, qtd, unidade, preço, obs, flags]
  // qtd null = sem quantidade. fixo = não muda com o número de pessoas.
  var COMIDA = [
    ["30/12 · quarta — Jantar rápido", [
      ["h1", "Hambúrguer pronto (congelado)", 60, "un", 130, "Sadia, Perdigão ou similar"],
      ["h2", "Pão de hambúrguer", 60, "un", 45],
      ["h3", "Queijo fatiado", 60, "fatias", 72, "Président 300 g · R$ 60/kg"],
      ["h4", "Salsicha para hot dog", 50, "un", 30],
      ["h5", "Pão de hot dog", 50, "un", 30],
      ["h6", "Batata palha", 1, "kg", 18],
      ["h7", "Milho e ervilha", 4, "latas", 20],
      ["h8", "Molhos e vinagrete", null, "", 27, "Ketchup, mostarda, maionese"]
    ]],
    ["31/12 · quinta — Almoço", [
      ["a1", "Macarrão", 3.5, "kg", 40],
      ["a2", "Calabresa", 1.5, "kg", 45, "Ou a mesma medida em salsicha"],
      ["a3", "Molho de tomate", 4, "kg", 40],
      ["a4", "Queijo ralado", 400, "g", 15]
    ]],
    ["31/12 · quinta — Ceia da virada: salgados", [
      ["c1", "Pernil com osso", 6, "kg", 108, "Congelado · R$ 17,98/kg"],
      ["c2", "Leitão assado", 1, "un", 400, "5 kg · só se achar — fora do total", { opt: true, fixo: true }],
      ["c3", "Carne de panela (acém ou paleta)", 3, "kg", 120],
      ["c4", "Tender suíno", 3, "kg", 237, "Seara Gourmet · R$ 78,98/kg"],
      ["c5", "Bacalhau dessalgado", 2.5, "kg", 270, "Desfiado Riberalves · R$ 108/kg"],
      ["c6", "Arroz com uva passa", 1.5, "kg", 15],
      ["c7", "Uva passa", 200, "g", 12],
      ["c8", "Arroz branco", 1.5, "kg", 15],
      ["c9", "Farofa pronta", 1.5, "kg", 35, "Com bacon e cebola"],
      ["c10", "Lentilha", 1, "kg", 28],
      ["c11", "Maionese de batata", 4, "kg", 100],
      ["c12", "Salpicão", 3, "kg", 80]
    ]],
    ["31/12 · quinta — Ceia da virada: doces", [
      ["d1", "Pão para rabanada", 50, "un", 30],
      ["d2", "Leite (rabanada)", 3, "L", 15],
      ["d3", "Ovos (rabanada)", 12, "un", 15],
      ["d4", "Açúcar e canela", 500, "g", 10],
      ["d5", "Sorvetão", 5, "L", 90],
      ["d6", "Pavê de chocolate", 2, "travessas", 70],
      ["d7", "Surpresa de uva", 50, "un", 50],
      ["d8", "Uva", 3, "kg", 60],
      ["d9", "Romã", 5, "un", 50],
      ["d10", "Panetone", 3, "un", 75]
    ]],
    ["01/01 · sexta — Almoço e jantar", [
      ["s1", "Sobras da ceia", null, "", 0, "Nada a comprar", { fixo: true }]
    ]],
    ["02/01 · sábado — Almoço: churrasco", [
      ["b1", "Alcatra", 5, "kg", 340, "Miolo Maturatta · R$ 67,99/kg"],
      ["b2", "Costela bovina", 5, "kg", 225, "Costela bafo Swift · R$ 43,50/kg · assa 5 h"],
      ["b3", "Cupim", 3, "kg", 210, "Assa Fácil Swift · R$ 70/kg"],
      ["b4", "Linguiça", 3, "kg", 115, "Toscana Sadia · R$ 38,39/kg"],
      ["b5", "Frango (sobrecoxa temperada)", 4, "kg", 50, "Sadia · R$ 12,59/kg"],
      ["b6", "Pão de alho", 25, "un", 60],
      ["b7", "Arroz", 2, "kg", 20],
      ["b8", "Farofa", 1, "kg", 25],
      ["b9", "Vinagrete", null, "", 25, "Tomate, cebola, pimentão"],
      ["b10", "Sal grosso", 1, "kg", 10, null, { fixo: true }],
      ["b11", "Carvão", 15, "kg", 90, "15 kg por causa da costela"]
    ]],
    ["02/01 · sábado — Jantar: pizza caseira", [
      ["p1", "Farinha de trigo", 5, "kg", 30, "Dá umas 16 pizzas"],
      ["p2", "Fermento biológico", 100, "g", 15],
      ["p3", "Mussarela", 3, "kg", 180, "R$ 60/kg"],
      ["p4", "Molho de tomate", 3, "kg", 30],
      ["p5", "Calabresa", 1, "kg", 30],
      ["p6", "Presunto", 1, "kg", 35, "Portuguesa"],
      ["p7", "Pepperoni", 500, "g", 35],
      ["p8", "Ovos", 12, "un", 15, "Portuguesa"],
      ["p9", "Cebola, tomate, azeitona, orégano", null, "", 35],
      ["p10", "Banana", 2, "kg", 15, "Banana nevada"],
      ["p11", "Doce de leite", 1, "kg", 25],
      ["p12", "Leite condensado e chocolate", 4, "latas", 35, "Brigadeiro"]
    ]],
    ["03/01 · domingo — Almoço", [
      ["f1", "Sobras do churrasco e da ceia", null, "", 0, "Último dia: acabar tudo", { fixo: true }]
    ]],
    ["Todos os dias — Bebidas e apoio", [
      ["t1", "Refrigerante 2 L (já comprado)", 10, "garrafas", 0, "Já está em casa", { fixo: true }],
      ["t2", "Refrigerante 2 L (falta)", 15, "garrafas", 150, "Para fechar 45 a 60 L"],
      ["t3", "Suco de caixinha 1 L", 15, "caixinhas", 120, "Para as crianças"],
      ["t4", "Gelo", 15, "kg", 45, "Comprar lá na hora"],
      ["t5", "Descartáveis", null, "", 120, "Pratos, copos, guardanapos"],
      ["t6", "Temperos, óleo, alho e sal", null, "", 85, null, { fixo: true }]
    ]]
  ];

  var ML = "https://lista.mercadolivre.com.br/";
  var DECO = [
    ["Essencial", [
      ["e1", "Cortina de LED 3x3 m, 300 leds", 2, "un", 70, "Varanda e pergolado", { fixo: true, link: ML + "cortina-led-3x3" }],
      ["e2", "Varal de lâmpadas bistrô 10 m", 1, "un", 110, "Área gourmet, sobre a mesa · IP65", { fixo: true, link: ML + "varal-luzes-bistro-externo" }],
      ["e3", "Fio de fada a pilha", 4, "un", 80, "Árvores e corrimão", { fixo: true, link: ML + "fio-de-fada-led-pilha" }],
      ["e4", "Luminária solar de espetar", 6, "un", 85, "Caminho até a piscina", { fixo: true, link: ML + "luminaria-solar-jardim-espeto" }],
      ["e5", "Kit réveillon dourado", 1, "kit", 65, "Balões e número 2027", { fixo: true, link: ML + "kit-decoracao-reveillon-dourado" }]
    ]],
    ["Extra", [
      ["x1", "Cortina metalizada de franja", 1, "un", 30, "Fundo de foto", { fixo: true, link: ML + "cortina-metalizada-franja-dourada" }],
      ["x2", "Adereços de meia-noite", 25, "un", 40, "Chapéus, óculos, cornetas", { link: ML + "kit-adereco-reveillon" }],
      ["x3", "Toalhas brancas e caminho de mesa", null, "", 60, "Mesa", { fixo: true }],
      ["x4", "Velas em potes de vidro e folhagem", null, "", 40, "Centro de mesa", { fixo: true }],
      ["x5", "Lanternas de papel", 6, "un", 45, "Penduradas nas árvores", { fixo: true }],
      ["x6", "Chuvinha fria", 2, "caixas", 25, "Brinde da meia-noite", { fixo: true }]
    ]]
  ];

  var ALL = [], byId = {};
  function collect(groups, kind) {
    groups.forEach(function (g) {
      g[1].forEach(function (r) {
        var f = r[6] || {};
        var it = {
          id: kind + "-" + r[0], nome: r[1], qtd: r[2], un: r[3] || "",
          base: r[4], obs: r[5] || null,
          opt: f.opt === true, fixo: f.fixo === true, link: f.link || null, kind: kind
        };
        ALL.push(it);
        byId[it.id] = it;
      });
    });
  }
  collect(COMIDA, "c");
  collect(DECO, "d");

  // ---- estado ----
  var marked = {}, precos = {}, pessoas = PESSOAS_BASE;
  var ref = null, pending = false, timer = null, migrou = false;

  function fator() { return pessoas / PESSOAS_BASE; }

  function valor(it) {
    if (Object.prototype.hasOwnProperty.call(precos, it.id)) return precos[it.id];
    if (it.fixo) return it.base;
    return Math.round(it.base * fator());
  }

  function numBR(v) {
    var s = (Math.round(v * 10) / 10).toString().replace(".", ",");
    return s;
  }

  function BRL(v) { return "R$ " + Math.round(v).toLocaleString("pt-BR"); }

  function qtdTexto(it) {
    if (it.qtd == null) return "";
    var v = it.qtd;
    if (!it.fixo) {
      v = it.qtd * fator();
      if (it.un === "kg" || it.un === "L") v = Math.round(v * 10) / 10;
      else if (it.un === "g" || it.un === "ml") v = Math.max(50, Math.round(v / 50) * 50);
      else v = Math.max(1, Math.ceil(v - 0.0001));
    }
    return numBR(v) + (it.un ? " " + it.un : "");
  }

  // ---- armazenamento local ----
  function readLocal() {
    try {
      var m = localStorage.getItem("reveillon-marcados");
      if (m) marked = JSON.parse(m) || {};
      var pv = parseInt(localStorage.getItem("reveillon-precos-ver"), 10);
      var p = localStorage.getItem("reveillon-precos");
      if (p && pv === PRECOS_VER) precos = JSON.parse(p) || {};
      else precos = {};
      var n = parseInt(localStorage.getItem("reveillon-pessoas"), 10);
      if (n >= 1 && n <= 200) pessoas = n;
    } catch (e) {}
  }
  function writeLocal() {
    try {
      localStorage.setItem("reveillon-marcados", JSON.stringify(marked));
      localStorage.setItem("reveillon-precos", JSON.stringify(precos));
      localStorage.setItem("reveillon-precos-ver", String(PRECOS_VER));
      localStorage.setItem("reveillon-pessoas", String(pessoas));
    } catch (e) {}
  }

  document.getElementById("versao").textContent = "Atualizado em 07/12 20:54";
  var stateEl = document.getElementById("state");
  function setState(msg) { stateEl.textContent = msg; }

  function save() {
    writeLocal();
    if (!ref) return;
    pending = true;
    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      pending = false;
      ref.set({ marcados: marked, precos: precos, pessoas: pessoas, precosVer: PRECOS_VER, em: Date.now() }).then(function () {
        setState("Sincronizado. O que um mudar aparece para o outro na hora.");
      })["catch"](function () {
        setState("Não consegui salvar agora. Está guardado neste aparelho e sobe quando a internet voltar.");
      });
    }, 500);
  }

  // ---- montagem ----
  var panels = document.getElementById("panels");
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function buildPanel(groups, kind) {
    var wrap = document.createElement("div");
    groups.forEach(function (g) {
      var sec = document.createElement("section");
      sec.className = "block";
      var h = document.createElement("h2");
      h.textContent = g[0];
      sec.appendChild(h);
      var cap = document.createElement("p");
      cap.className = "cap";
      sec.appendChild(cap);

      var list = document.createElement("div");
      list.className = "list";
      g[1].forEach(function (r) {
        var it = byId[kind + "-" + r[0]];
        var row = document.createElement("div");
        row.className = "row";
        row.dataset.id = it.id;
        row.setAttribute("role", "button");
        row.setAttribute("tabindex", "0");
        row.setAttribute("aria-pressed", "false");

        var tick = document.createElement("span");
        tick.className = "tick";
        tick.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6"/></svg>';

        var mid = document.createElement("span");
        mid.className = "mid";
        var nm = document.createElement("span");
        nm.className = "name";
        nm.textContent = it.nome;
        if (it.opt) {
          var tg = document.createElement("span");
          tg.className = "tag";
          tg.textContent = "opcional";
          nm.appendChild(tg);
        }
        mid.appendChild(nm);
        var mt = document.createElement("span");
        mt.className = "meta";
        mid.appendChild(mt);
        it._meta = mt;

        var pr = document.createElement("button");
        pr.type = "button";
        pr.className = "price";
        pr.dataset.id = it.id;
        pr.title = "Tocar para trocar o valor";

        row.appendChild(tick);
        row.appendChild(mid);
        row.appendChild(pr);
        list.appendChild(row);
      });
      sec.appendChild(list);
      sec._cap = cap;
      sec._ids = g[1].map(function (r) { return kind + "-" + r[0]; });
      wrap.appendChild(sec);
    });
    return wrap;
  }

  var panelComida = buildPanel(COMIDA, "c");
  var panelDeco = buildPanel(DECO, "d");
  panels.appendChild(panelComida);
  panels.appendChild(panelDeco);
  panelDeco.hidden = true;

  var sections = [].slice.call(panels.querySelectorAll(".block"));
  var filtro = "todos";

  function paint() {
    var done = 0, left = 0, total = 0, nDone = 0, nAll = 0;
    ALL.forEach(function (it) {
      var on = !!marked[it.id];
      var v = valor(it);
      if (on) { done += v; nDone++; }
      if (!it.opt) {
        total += v;
        if (!on) left += v;
      }
      if (!it.opt || on) nAll++;
    });
    document.getElementById("n-done").textContent = BRL(done);
    document.getElementById("n-left").textContent = BRL(left);
    document.getElementById("n-total").textContent = BRL(total);
    document.getElementById("pbar").style.width = (nAll ? Math.round(nDone / nAll * 100) : 0) + "%";
    document.getElementById("n-pessoas").textContent = pessoas;
    document.getElementById("por-pessoa").textContent = BRL(total / pessoas) + " por pessoa";

    ALL.forEach(function (it) {
      if (!it._meta) return;
      var bits = [];
      var q = qtdTexto(it);
      if (q) bits.push(esc(q));
      if (it.obs) bits.push(esc(it.obs));
      if (it.link) bits.push('<a href="' + esc(it.link) + '" target="_blank" rel="noopener">ver no Mercado Livre</a>');
      it._meta.innerHTML = bits.join(" · ");
    });

    panels.querySelectorAll(".row").forEach(function (row) {
      var on = !!marked[row.dataset.id];
      row.setAttribute("aria-pressed", on ? "true" : "false");
      row.hidden = (filtro === "comprados" && !on) || (filtro === "falta" && on);
    });
    panels.querySelectorAll(".price").forEach(function (pr) {
      if (pr.hidden) return;
      var it = byId[pr.dataset.id];
      var v = valor(it);
      pr.textContent = v > 0 ? BRL(v) : "—";
      pr.classList.toggle("edited", Object.prototype.hasOwnProperty.call(precos, it.id));
    });

    document.getElementById("f-done").setAttribute("aria-pressed", filtro === "comprados" ? "true" : "false");
    document.getElementById("f-left").setAttribute("aria-pressed", filtro === "falta" ? "true" : "false");

    sections.forEach(function (sec) {
      var ids = sec._ids, soma = 0, feitos = 0;
      ids.forEach(function (id) {
        var it = byId[id];
        if (!it.opt) soma += valor(it);
        if (marked[id]) feitos++;
      });
      sec._cap.textContent = feitos + " de " + ids.length + " · " + BRL(soma);
      sec.hidden = filtro !== "todos" && !ids.some(function (id) {
        return filtro === "comprados" ? !!marked[id] : !marked[id];
      });
    });

    var visivel = panelComida.hidden ? panelDeco : panelComida;
    var blocos = [].slice.call(visivel.querySelectorAll(".block"));
    document.getElementById("vazio").hidden = !blocos.every(function (s) { return s.hidden; });
    document.getElementById("reset-precos").hidden = Object.keys(precos).length === 0;
  }

  // ---- interações ----
  function alternar(id) {
    if (marked[id]) delete marked[id]; else marked[id] = true;
    paint();
    save();
  }

  function editarPreco(btn) {
    if (btn.hidden) return;
    var it = byId[btn.dataset.id];
    var input = document.createElement("input");
    input.className = "price-input";
    input.type = "text";
    input.inputMode = "decimal";
    input.value = String(valor(it)).replace(".", ",");
    input.setAttribute("aria-label", "Valor de " + it.nome + " em reais");
    btn.hidden = true;
    btn.parentNode.insertBefore(input, btn);
    var fechado = false;
    function fechar(commit) {
      if (fechado) return;
      fechado = true;
      if (commit) {
        var txt = input.value.replace(/[^0-9,.-]/g, "").replace(/\./g, "").replace(",", ".");
        var n = parseFloat(txt);
        if (!isNaN(n) && n >= 0) {
          if (!it.fixo && Math.round(it.base * fator()) === n) delete precos[it.id];
          else if (it.fixo && it.base === n) delete precos[it.id];
          else precos[it.id] = n;
          save();
        }
      }
      input.remove();
      btn.hidden = false;
      paint();
      btn.focus();
    }
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { ev.preventDefault(); fechar(true); }
      else if (ev.key === "Escape") { ev.preventDefault(); fechar(false); }
    });
    input.addEventListener("blur", function () { fechar(true); });
    input.focus();
    input.select();
  }

  panels.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t.tagName === "A") return;
    var pr = t.closest(".price");
    if (pr) { ev.stopPropagation(); editarPreco(pr); return; }
    var row = t.closest(".row");
    if (row) alternar(row.dataset.id);
  });

  panels.addEventListener("keydown", function (ev) {
    var row = ev.target.closest ? ev.target.closest(".row") : null;
    if (!row || ev.target !== row) return;
    if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); alternar(row.dataset.id); }
  });

  function setPessoas(n) {
    n = Math.max(1, Math.min(200, Math.round(n)));
    if (n === pessoas) return;
    pessoas = n;
    paint();
    save();
  }
  document.getElementById("menos").addEventListener("click", function () { setPessoas(pessoas - 1); });
  document.getElementById("mais").addEventListener("click", function () { setPessoas(pessoas + 1); });
  document.getElementById("n-pessoas").addEventListener("click", function () {
    var btn = this;
    var input = document.createElement("input");
    input.className = "pessoas-input";
    input.type = "text";
    input.inputMode = "numeric";
    input.value = String(pessoas);
    input.setAttribute("aria-label", "Número de pessoas");
    btn.hidden = true;
    btn.parentNode.insertBefore(input, btn);
    var fechado = false;
    function fechar(commit) {
      if (fechado) return;
      fechado = true;
      var n = parseInt(input.value.replace(/[^0-9]/g, ""), 10);
      input.remove();
      btn.hidden = false;
      if (commit && n >= 1) setPessoas(n);
      paint();
    }
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { ev.preventDefault(); fechar(true); }
      else if (ev.key === "Escape") { ev.preventDefault(); fechar(false); }
    });
    input.addEventListener("blur", function () { fechar(true); });
    input.focus();
    input.select();
  });

  document.getElementById("reset").addEventListener("click", function () {
    marked = {};
    paint();
    save();
  });
  document.getElementById("reset-precos").addEventListener("click", function () {
    precos = {};
    paint();
    save();
  });

  function selectTab(which) {
    document.getElementById("tab-comida").setAttribute("aria-selected", which === "comida" ? "true" : "false");
    document.getElementById("tab-deco").setAttribute("aria-selected", which === "deco" ? "true" : "false");
    panelComida.hidden = which !== "comida";
    panelDeco.hidden = which !== "deco";
    paint();
  }
  document.getElementById("tab-comida").addEventListener("click", function () { selectTab("comida"); });
  document.getElementById("tab-deco").addEventListener("click", function () { selectTab("deco"); });

  function setFiltro(f) { filtro = filtro === f ? "todos" : f; paint(); }
  document.getElementById("f-done").addEventListener("click", function () { setFiltro("comprados"); });
  document.getElementById("f-left").addEventListener("click", function () { setFiltro("falta"); });

  readLocal();
  paint();
  setState("Toque no item para marcar; toque no valor para trocar o preço.");

  // ---- sincronização ----
  var aviso = document.getElementById("aviso");
  function mostraAviso(texto, tom) {
    aviso.textContent = texto;
    aviso.className = "aviso" + (tom ? " " + tom : "");
    aviso.hidden = false;
  }

  var configOk = FIREBASE_CONFIG && typeof FIREBASE_CONFIG.databaseURL === "string" &&
    FIREBASE_CONFIG.databaseURL.indexOf("COLE-AQUI") === -1 &&
    FIREBASE_CONFIG.databaseURL.indexOf("https://") === 0;

  if (!configOk) {
    mostraAviso("Modo local: as marcações ficam só neste aparelho.", "alerta");
    return;
  }
  if (typeof firebase === "undefined") {
    mostraAviso("Não consegui carregar o Firebase. Verifique a internet e recarregue a página.", "alerta");
    return;
  }

  try {
    firebase.initializeApp(FIREBASE_CONFIG);
    ref = firebase.database().ref("listas/" + SALA);
  } catch (e) {
    mostraAviso("Não consegui ligar no Firebase.", "alerta");
    return;
  }

  firebase.database().ref(".info/connected").on("value", function (s) {
    if (s.val() === true) {
      aviso.hidden = true;
      setState("Sincronizado. O que um mudar aparece para o outro na hora.");
    } else {
      mostraAviso("Sem conexão agora. Pode mexer assim mesmo: sincroniza quando a internet voltar.", "");
    }
  });

  ref.on("value", function (snap) {
    if (timer || pending) return;
    var data = snap.val();
    if (!data) return;
    if (data.marcados && typeof data.marcados === "object") {
      var cm = {};
      Object.keys(data.marcados).forEach(function (k) { if (byId[k] && data.marcados[k]) cm[k] = true; });
      marked = cm;
    } else { marked = {}; }
    if (!migrou) {
      migrou = true;
      if (data.precosVer !== PRECOS_VER) {
        precos = {};
        if (data.marcados && typeof data.marcados === "object") {
          var m0 = {};
          Object.keys(data.marcados).forEach(function (k) { if (byId[k] && data.marcados[k]) m0[k] = true; });
          marked = m0;
        }
        var n0 = data.pessoas;
        if (typeof n0 === "number" && isFinite(n0) && n0 >= 1 && n0 <= 200) pessoas = Math.round(n0);
        writeLocal();
        paint();
        save();
        return;
      }
    }
    if (data.precos && typeof data.precos === "object") {
      var cp = {};
      Object.keys(data.precos).forEach(function (k) {
        var v = data.precos[k];
        if (byId[k] && typeof v === "number" && isFinite(v) && v >= 0) cp[k] = v;
      });
      precos = cp;
    } else { precos = {}; }
    var n = data.pessoas;
    if (typeof n === "number" && isFinite(n) && n >= 1 && n <= 200) pessoas = Math.round(n);
    writeLocal();
    paint();
  }, function () {
    mostraAviso("Não consegui ler os dados. Confira as regras do banco no Firebase.", "alerta");
  });
})();

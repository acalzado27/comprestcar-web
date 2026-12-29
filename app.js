(function () {
  var C = window.COMPRESTCAR, d = document;
  var $ = function (s) { return d.querySelector(s); };
  // lee montos como 200000, 200,000, 200.000 o 200,000.50; conserva el signo para poder avisar
  var num = function (v) {
    v = String(v).trim();
    if (/^-?\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    v = v.replace(/,/g, '');
    return /^-?(\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN;
  };
  var rd = function (n) { return 'RD$' + Math.round(n).toLocaleString('en-US'); };
  var wa = function (t) { return 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(t); };

  // menú en celular
  var bot = $('.menu'), nav = $('#nav');
  if (bot) {
    var cerrar = function () { nav.classList.remove('abierto'); bot.setAttribute('aria-expanded', 'false'); bot.textContent = 'Menú'; };
    bot.addEventListener('click', function () {
      if (nav.classList.contains('abierto')) return cerrar();
      nav.classList.add('abierto'); bot.setAttribute('aria-expanded', 'true'); bot.textContent = 'Cerrar';
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) cerrar(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('abierto')) { cerrar(); bot.focus(); } });
  }

  // botón fijo del celular: aparece cuando la portada ya pasó y se esconde en el formulario y el pie
  var fijo = $('.fijo');
  if (fijo && 'IntersectionObserver' in window) {
    var tapan = new Set(), ob = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? tapan.add(e.target) : tapan.delete(e.target); });
      fijo.classList.toggle('ver', !tapan.size);
    });
    d.querySelectorAll('.hero-t,.tit,.form,.est,.cierre,.pie').forEach(function (e) { ob.observe(e); });
  }

  // separador de miles, sin mover el cursor
  var miles = function (v) {
    v = v.replace(/[^\d.,-]/g, '');
    if (/^-?\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    v = v.replace(/,/g, '');
    var m = v.match(/^(-?)0*(\d+)(\.\d{0,2})?$/);
    return m ? m[1] + m[2].replace(/\B(?=(\d{3})+$)/g, ',') + (m[3] || '') : v;
  };
  d.querySelectorAll('[data-dinero]').forEach(function (i) {
    i.addEventListener('input', function () {
      var der = i.value.slice(i.selectionStart).replace(/,/g, '').length, n = miles(i.value), p = n.length;
      if (n === i.value) return;
      i.value = n;
      while (der > 0 && p > 0) if (n[--p] !== ',') der--;
      i.setSelectionRange(p, p);
    });
  });

  // estimador: porcentaje máximo sobre el valor del vehículo
  var ev = $('#est-valor');
  if (ev) {
    var pinta = function () {
      var t = ev.value.trim(), v = num(t);
      var e = !t ? 'Escribe cuánto vale tu vehículo.' : !(v > 0) ? 'Escribe un valor mayor que cero, solo con números.' : v > C.calculadora.montoTope ? 'Es un número demasiado grande para calcular.' : '';
      ev.setAttribute('aria-invalid', !!e); $('#est-e').textContent = e;
      $('#est-res').textContent = e ? 'RD$ —' : rd(v * C.porcentajeMaximo / 100);
      if (!e) $('#est-wa').href = wa('Hola, Comprestcar. Mi vehículo vale aproximadamente ' + rd(v) + '. Quiero saber cuánto me pueden prestar.');
    };
    $('#est-wa').addEventListener('click', function (e) {
      if (ev.getAttribute('aria-invalid') === 'true') { e.preventDefault(); ev.focus(); }
    });
    ev.addEventListener('input', pinta); pinta();
  }

  // calculadora: cuota fija (sistema francés)
  var cf = $('#calc');
  if (cf) {
    var K = C.calculadora, ult = null;
    // plazo y tasa: punto o coma siempre son decimales (1.667 = 1,667)
    var decimal = function (v) {
      v = v.replace(/\s*%$/, '').replace(',', '.');
      return /^-?(\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN;
    };
    var rd2 = function (n) { return 'RD$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var lee = function (id, malo) {
      var c = d.getElementById(id), t = c.value.trim();
      var n = id === 'calc-monto' ? num(t) : decimal(t);
      var e = malo(t, n);
      c.setAttribute('aria-invalid', !!e); d.getElementById(id + '-e').textContent = e || '';
      return e ? null : n;
    };
    var calcula = function () {
      var p = lee('calc-monto', function (t, n) {
        return !t ? 'Escribe el monto.' : !(n > 0) ? 'Escribe un monto mayor que cero.' : n > K.montoTope ? 'Es un número demasiado grande para calcular.' : '';
      });
      var n = lee('calc-plazo', function (t, n) {
        return !t ? 'Escribe los meses.' : !(n >= 1) || n % 1 ? 'Escribe meses completos, desde 1.' : n > K.plazoTope ? 'Son demasiados meses para calcular.' : '';
      });
      var i = lee('calc-tasa', function (t, n) {
        return !t ? 'Escribe la tasa. Puede ser 0.' : !(n >= 0) ? 'Escribe una tasa de 0 o más.' : n > K.tasaTope ? 'Es una tasa demasiado alta para calcular.' : '';
      });
      if (p === null || n === null || i === null) {
        ult = null;
        ['res', 'total', 'int'].forEach(function (k) { $('#calc-' + k).textContent = 'RD$ —'; });
        return;
      }
      var r = i / 100, q = r ? p * r / -Math.expm1(-n * Math.log1p(r)) : p / n, total = q * n;
      $('#calc-res').textContent = rd2(q);
      $('#calc-total').textContent = rd2(total);
      $('#calc-int').textContent = rd2(Math.max(0, total - p));
      ult = true;
      $('#calc-wa').href = wa('Hola, Comprestcar. Hice este cálculo en su página:\n\nMonto: ' + rd2(p).replace('.00', '') + '\nPlazo: ' + n + (n === 1 ? ' mes' : ' meses') +
        '\nCuota estimada: ' + rd2(q) + ' al mes, con una tasa de ejemplo de ' + i + ' % mensual\n\n¿Cuál sería mi cuota real?');
    };
    cf.addEventListener('input', calcula);
    cf.addEventListener('submit', function (e) { e.preventDefault(); });
    $('#calc-wa').addEventListener('click', function (e) {
      if (!ult) { e.preventDefault(); cf.querySelector('[aria-invalid=true]').focus(); }
    });
    calcula();
  }

  // solicitud: arma el mensaje y abre WhatsApp; no envía ni guarda nada
  var f = $('#solicitud');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var primero = null;
      f.querySelectorAll('[required]').forEach(function (c) {
        var falta = !c.value.trim(), er = d.getElementById(c.id + '-e');
        c.setAttribute('aria-invalid', falta); er.textContent = falta ? c.dataset.falta : '';
        if (falta && !primero) primero = c;
      });
      if (primero) return primero.focus();
      var v = function (n) { return f.elements[n].value.trim(); };
      var l = ['Hola, Comprestcar. Quiero solicitar un préstamo con mi vehículo como garantía.', '',
        'Nombre: ' + v('nombre'), 'Vehículo: ' + v('vehiculo'), 'Año: ' + v('anio')];
      if (num(v('valor')) > 0) l.push('Valor aproximado: ' + rd(num(v('valor'))));
      if (num(v('monto')) > 0) l.push('Monto que necesito: ' + rd(num(v('monto'))));
      if (v('uso')) l.push('Lo quiero para: ' + v('uso'));
      window.open(wa(l.join('\n')), '_blank', 'noopener');
    });
    f.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) {
        e.target.setAttribute('aria-invalid', 'false'); d.getElementById(e.target.id + '-e').textContent = '';
      }
    });
  }
})();

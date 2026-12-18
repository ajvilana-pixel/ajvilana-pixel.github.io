// Estado global de la aplicación
let currentMode = 'limits';

// Catálogo de ejemplos para ambos modos
const LIMIT_EXAMPLES = [
  { label: '0/0 Algebraico', expr: '(x^2 - 4) / (x - 2)', point: '2', dir: 'both' },
  { label: '0/0 Trigonométrico', expr: 'sin(x) / x', point: '0', dir: 'both' },
  { label: '∞/∞ Racional', expr: '(3*x^2 + 2*x - 1) / (5*x^2 - 4)', point: 'inf', dir: 'both' },
  { label: '∞ - ∞ Radical', expr: 'sqrt(x^2 + 3*x) - x', point: 'inf', dir: 'both' },
  { label: '0 · ∞ Producto', expr: 'x * ln(x)', point: '0', dir: 'right' },
  { label: '1^∞ Euler', expr: '(1 + 1/x)^x', point: 'inf', dir: 'both' },
  { label: '0^0 Potencia', expr: 'x^x', point: '0', dir: 'right' },
  { label: '∞^0 Potencia', expr: 'x^(1/x)', point: 'inf', dir: 'both' },
  { label: 'Lateral ±∞', expr: '1 / (x - 3)', point: '3', dir: 'both' }
];

const DERIV_EXAMPLES = [
  { label: 'Regla de la Potencia', expr: '5*x^4 - 3*x^2 + 7*x - 2', order: '1' },
  { label: 'Regla del Producto', expr: 'x^2 * sin(x)', order: '1' },
  { label: 'Regla del Cociente', expr: '(x^2 + 1) / (x - 3)', order: '1' },
  { label: 'Regla de la Cadena', expr: 'sin(3*x^2 + 1)', order: '1' },
  { label: 'Exponencial y Log', expr: 'exp(2*x) * ln(x)', order: '1' },
  { label: 'Cadena Compuesta', expr: 'sqrt(1 + cos(x)^2)', order: '1' },
  { label: '2.ª Derivada', expr: 'x^3 * exp(x)', order: '2' }
];

// Referencias a elementos del DOM
const funcInput = document.getElementById('func-input');
const limitPointInput = document.getElementById('limit-point');
const limitDirSelect = document.getElementById('limit-dir');
const derivOrderSelect = document.getElementById('deriv-order');
const derivEvalInput = document.getElementById('deriv-eval');

// Escuchadores de eventos para actualización en tiempo real
funcInput.addEventListener('input', updatePreview);
limitPointInput.addEventListener('input', updatePreview);
limitDirSelect.addEventListener('change', updatePreview);
derivOrderSelect.addEventListener('change', updatePreview);

// Normalización de expresiones antes de pasarlas a math.js
function normalizeExpr(str) {
  return str
    .replace(/\bln\(/g, 'log(')
    .replace(/∞/g, 'Infinity')
    .replace(/\binf\b/gi, 'Infinity')
    .trim();
}

// Conversión segura de string matemático a LaTeX
function toSafeTex(exprStr) {
  try {
    const node = math.parse(normalizeExpr(exprStr));
    let tex = node.toTex({ parenthesis: 'auto' });
    tex = tex.replace(/\\ln/g, '\\ln').replace(/\\log/g, '\\ln');
    return tex;
  } catch (e) {
    return exprStr;
  }
}

// Cambio de pestaña entre Límites y Derivadas
function switchMode(mode) {
  currentMode = mode;
  const tabLimits = document.getElementById('tab-limits');
  const tabDerivs = document.getElementById('tab-derivatives');
  const limitsCtrl = document.getElementById('limits-controls');
  const derivsCtrl = document.getElementById('derivatives-controls');

  if (mode === 'limits') {
    tabLimits.className = 'px-4 py-1.5 rounded-lg text-sm font-semibold transition-all bg-emerald-600 text-white shadow';
    tabDerivs.className = 'px-4 py-1.5 rounded-lg text-sm font-semibold transition-all text-slate-400 hover:text-white';
    limitsCtrl.classList.remove('hidden');
    derivsCtrl.classList.add('hidden');
    derivsCtrl.classList.remove('grid');
    document.getElementById('examples-title').textContent = 'Casos de Indeterminación (Clic para probar)';
    funcInput.value = '(x^2 - 4) / (x - 2)';
    limitPointInput.value = '2';
    limitDirSelect.value = 'both';
  } else {
    tabDerivs.className = 'px-4 py-1.5 rounded-lg text-sm font-semibold transition-all bg-emerald-600 text-white shadow';
    tabLimits.className = 'px-4 py-1.5 rounded-lg text-sm font-semibold transition-all text-slate-400 hover:text-white';
    limitsCtrl.classList.add('hidden');
    derivsCtrl.classList.remove('hidden');
    derivsCtrl.classList.add('grid');
    document.getElementById('examples-title').textContent = 'Reglas de Derivación (Clic para probar)';
    funcInput.value = 'x^2 * sin(x)';
    derivOrderSelect.value = '1';
    derivEvalInput.value = '';
  }

  renderExamples();
  updatePreview();
  calculate();
}

// Renderizado de botones de ejemplos
function renderExamples() {
  const container = document.getElementById('examples-container');
  container.innerHTML = '';
  const list = currentMode === 'limits' ? LIMIT_EXAMPLES : DERIV_EXAMPLES;

  list.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'text-xs px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-emerald-600/30 hover:text-emerald-200 border border-slate-700 hover:border-emerald-500/50 text-slate-300 transition-all cursor-pointer';
    btn.textContent = item.label;
    btn.onclick = () => {
      funcInput.value = item.expr;
      if (currentMode === 'limits') {
        limitPointInput.value = item.point;
        limitDirSelect.value = item.dir || 'both';
      } else {
        derivOrderSelect.value = item.order || '1';
      }
      updatePreview();
      calculate();
    };
    container.appendChild(btn);
  });
}

// Utilidades del teclado matemático
function insertToken(token) {
  const start = funcInput.selectionStart;
  const end = funcInput.selectionEnd;
  const val = funcInput.value;
  funcInput.value = val.substring(0, start) + token + val.substring(end);
  funcInput.focus();
  funcInput.selectionStart = funcInput.selectionEnd = start + token.length;
  updatePreview();
}

function clearInput() {
  funcInput.value = '';
  funcInput.focus();
  updatePreview();
}

function setLimitPoint(val) {
  limitPointInput.value = val;
  updatePreview();
}

// Actualización de la vista previa en LaTeX
function updatePreview() {
  const previewEl = document.getElementById('latex-preview');
  const rawExpr = funcInput.value.trim();
  if (!rawExpr) {
    previewEl.innerHTML = '<span class="text-slate-600 text-sm">Ingresa una función para previsualizar...</span>';
    return;
  }

  try {
    const fTex = toSafeTex(rawExpr);
    let fullTex = '';
    if (currentMode === 'limits') {
      const pt = limitPointInput.value.trim() || '0';
      const dir = limitDirSelect.value;
      let ptTex = pt.replace(/inf/gi, '\\infty').replace(/pi/gi, '\\pi');
      if (dir === 'right') ptTex += '^{+}';
      if (dir === 'left') ptTex += '^{-}';
      fullTex = `\\lim_{x \\to ${ptTex}} \\left( ${fTex} \\right)`;
    } else {
      const order = parseInt(derivOrderSelect.value, 10);
      const op = order === 1 ? '\\frac{d}{dx}' : `\\frac{d^{${order}}}{dx^{${order}}}`;
      fullTex = `${op} \\left[ ${fTex} \\right]`;
    }
    katex.render(fullTex, previewEl, { throwOnError: false, displayMode: false });
  } catch (e) {
    previewEl.textContent = rawExpr;
  }
}

// ==========================================
// MOTOR DE CÁLCULO DE LÍMITES E INDETERMINACIONES
// ==========================================
function parseTargetPoint(ptStr) {
  const clean = ptStr.trim().toLowerCase();
  if (clean === 'inf' || clean === '+inf' || clean === 'infinity' || clean === '∞') return Infinity;
  if (clean === '-inf' || clean === '-infinity' || clean === '-∞') return -Infinity;
  try {
    return math.evaluate(clean);
  } catch {
    return NaN;
  }
}

function evalAt(compiled, xVal) {
  try {
    const res = compiled.evaluate({ x: xVal });
    if (typeof res === 'object' && res !== null && 're' in res) {
      return Math.abs(res.im) < 1e-10 ? res.re : NaN;
    }
    return typeof res === 'number' ? res : NaN;
  } catch {
    return NaN;
  }
}

function formatNumberToTex(val) {
  if (Number.isNaN(val)) return '\\text{No existe (}\\nexists\\text{)}';
  if (val === Infinity) return '+\\infty';
  if (val === -Infinity) return '-\\infty';
  if (Math.abs(val) < 1e-11) return '0';

  const constants = [
    { val: Math.E, tex: 'e' },
    { val: 1 / Math.E, tex: '\\frac{1}{e}' },
    { val: Math.PI, tex: '\\pi' },
    { val: Math.PI / 2, tex: '\\frac{\\pi}{2}' },
    { val: Math.PI / 4, tex: '\\frac{\\pi}{4}' },
    { val: Math.sqrt(2), tex: '\\sqrt{2}' },
    { val: Math.sqrt(3), tex: '\\sqrt{3}' },
    { val: 0.5, tex: '\\frac{1}{2}' },
    { val: -0.5, tex: '-\\frac{1}{2}' },
    { val: 1 / 3, tex: '\\frac{1}{3}' },
    { val: 2 / 3, tex: '\\frac{2}{3}' },
    { val: 3 / 5, tex: '\\frac{3}{5}' },
    { val: 1.5, tex: '\\frac{3}{2}' }
  ];

  for (const c of constants) {
    if (Math.abs(val - c.val) < 1e-6) return c.tex;
    if (Math.abs(val + c.val) < 1e-6) return '-' + c.tex;
  }

  const rounded = Math.round(val * 1e6) / 1e6;
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(6).replace(/\.?0+$/, '');
}

// Aproximación numérica mediante sucesión de Richardson / paso decreciente
function numericLimitOneSided(compiled, target, side) {
  const samples = [];
  if (target === Infinity || target === -Infinity) {
    const sign = target === Infinity ? 1 : -1;
    const steps = [1e2, 1e3, 1e4, 1e5, 1e6];
    for (const s of steps) {
      const y = evalAt(compiled, sign * s);
      if (!Number.isNaN(y)) samples.push(y);
    }
  } else {
    const sign = side === 'right' ? 1 : -1;
    const deltas = [1e-2, 1e-4, 1e-6, 1e-8, 1e-10];
    for (const d of deltas) {
      const y = evalAt(compiled, target + sign * d);
      if (!Number.isNaN(y)) samples.push(y);
    }
  }

  if (samples.length < 2) return NaN;
  const last = samples[samples.length - 1];
  const prev = samples[samples.length - 2];

  // Detección de divergencia hacia ±∞
  if (Math.abs(last) > 1e7 && Math.abs(last) > Math.abs(prev) * 5) {
    return last > 0 ? Infinity : -Infinity;
  }
  if (!Number.isFinite(last)) return last;

  if (Math.abs(last - prev) < 1e-3 || Math.abs(last - prev) / (Math.abs(last) + 1) < 1e-4) {
    return last;
  }
  return NaN;
}

// Clasificación de la forma inicial e indeterminación
function detectIndeterminacy(node, target, side) {
  const probeX = target === Infinity ? 1e6 :
                 target === -Infinity ? -1e6 :
                 target + (side === 'left' ? -1e-7 : 1e-7);

  if (node.isOperatorNode && node.op === '/') {
    const numCompiled = node.args[0].compile();
    const denCompiled = node.args[1].compile();
    const nVal = evalAt(numCompiled, probeX);
    const dVal = evalAt(denCompiled, probeX);

    const nZero = Math.abs(nVal) < 1e-4;
    const dZero = Math.abs(dVal) < 1e-4;
    const nInf = Math.abs(nVal) > 1e4 || !Number.isFinite(nVal);
    const dInf = Math.abs(dVal) > 1e4 || !Number.isFinite(dVal);

    if (nZero && dZero) return { type: '0/0', desc: 'Cociente de infinitésimos (0 / 0)', strategy: 'Factorización, conjugado o Regla de L\'Hôpital: lim f(x)/g(x) = lim f\'(x)/g\'(x).' };
    if (nInf && dInf) return { type: '∞/∞', desc: 'Cociente de infinitos (∞ / ∞)', strategy: 'División entre la mayor potencia dominante o aplicación iterada de la Regla de L\'Hôpital.' };
    if (!nZero && dZero) return { type: 'k/0', desc: 'Constante no nula sobre cero (k / 0)', strategy: 'Análisis de signos laterales para determinar divergencia hacia +∞ o -∞.' };
  }

  if (node.isOperatorNode && node.op === '*') {
    const aVal = evalAt(node.args[0].compile(), probeX);
    const bVal = evalAt(node.args[1].compile(), probeX);
    const aZero = Math.abs(aVal) < 1e-4, bZero = Math.abs(bVal) < 1e-4;
    const aInf = Math.abs(aVal) > 1e4, bInf = Math.abs(bVal) > 1e4;
    if ((aZero && bInf) || (aInf && bZero)) {
      return { type: '0 · ∞', desc: 'Producto indeterminado (0 · ∞)', strategy: 'Reescribir como cociente f(x) / (1/g(x)) para transformar en 0/0 o ∞/∞ y aplicar L\'Hôpital.' };
    }
  }

  if (node.isOperatorNode && node.op === '-') {
    const aVal = evalAt(node.args[0].compile(), probeX);
    const bVal = evalAt(node.args[1].compile(), probeX);
    if (aVal > 1e3 && bVal > 1e3) {
      return { type: '∞ - ∞', desc: 'Diferencia de infinitos (∞ - ∞)', strategy: 'Multiplicar y dividir por la expresión conjugada o reducir a común denominador.' };
    }
  }

  if (node.isOperatorNode && node.op === '^') {
    const baseVal = evalAt(node.args[0].compile(), probeX);
    const expVal = evalAt(node.args[1].compile(), probeX);
    const baseOne = Math.abs(baseVal - 1) < 1e-3;
    const baseZero = Math.abs(baseVal) < 1e-4;
    const baseInf = Math.abs(baseVal) > 1e4;
    const expZero = Math.abs(expVal) < 1e-4;
    const expInf = Math.abs(expVal) > 1e4;

    if (baseOne && expInf) return { type: '1^∞', desc: 'Potencia indeterminada (1^∞)', strategy: 'Identidad exponencial e^{lim g(x)·(f(x)-1)} o transformación logarítmica L = e^{lim g(x)·ln f(x)}.' };
    if (baseZero && expZero) return { type: '0^0', desc: 'Potencia indeterminada (0^0)', strategy: 'Aplicar logaritmo natural: ln(L) = lim [g(x) · ln(f(x))], convirtiendo a 0 · (-∞).' };
    if (baseInf && expZero) return { type: '∞^0', desc: 'Potencia indeterminada (∞^0)', strategy: 'Aplicar logaritmo natural: ln(L) = lim [g(x) · ln(f(x))], convirtiendo a 0 · ∞.' };
  }

  return null;
}

// Resuelve límites aplicando sustitución directa, L'Hôpital simbólico y verificación lateral
function solveLimit(rawExpr, ptStr, dir) {
  const steps = [];
  const norm = normalizeExpr(rawExpr);
  const node = math.parse(norm);
  const compiled = node.compile();
  const target = parseTargetPoint(ptStr);

  if (Number.isNaN(target)) {
    throw new Error('El punto al que tiende x no es válido.');
  }

  const fTex = toSafeTex(rawExpr);
  const ptTex = target === Infinity ? '+\\infty' : target === -Infinity ? '-\\infty' : formatNumberToTex(target);

  // Paso 1: Sustitución directa
  let directVal = Number.isFinite(target) ? evalAt(compiled, target) : NaN;
  const indet = detectIndeterminacy(node, target, dir === 'left' ? 'left' : 'right');

  if (indet) {
    steps.push({
      title: `1. Evaluación Inicial e Indeterminación [${indet.type}]`,
      detail: `Al evaluar el comportamiento cuando x → ${ptStr}, surge la forma indeterminada ${indet.desc}.`,
      latex: `\\lim_{x \\to ${ptTex}} \\left(${fTex}\\right) \\longrightarrow \\text{Forma } \\left[${indet.type}\\right]`
    });

    steps.push({
      title: '2. Estrategia Analítica Recomendada',
      detail: indet.strategy,
      latex: ''
    });

    // Si es 0/0 o ∞/∞, aplicar Regla de L'Hôpital simbólica
    if ((indet.type === '0/0' || indet.type === '∞/∞') && node.isOperatorNode && node.op === '/') {
      try {
        let numNode = node.args[0];
        let denNode = node.args[1];
        for (let iter = 1; iter <= 3; iter++) {
          numNode = math.derivative(numNode, 'x');
          denNode = math.derivative(denNode, 'x');
          const dRatio = new math.OperatorNode('/', 'divide', [numNode, denNode]);
          const dCompiled = dRatio.compile();
          const testX = Number.isFinite(target) ? target : (target === Infinity ? 1e6 : -1e6);
          const candidate = Number.isFinite(target) ? evalAt(dCompiled, testX) : numericLimitOneSided(dCompiled, target, 'right');

          steps.push({
            title: `3.${iter} Aplicación de la Regla de L'Hôpital (Iteración ${iter})`,
            detail: 'Derivamos numerador y denominador de forma independiente respecto a x:',
            latex: `\\lim_{x \\to ${ptTex}} \\frac{${numNode.toTex()}}{${denNode.toTex()}}`
          });

          if (!Number.isNaN(candidate) && Number.isFinite(candidate)) {
            break;
          }
        }
      } catch (e) {
        // Si falla la derivada simbólica continúa hacia el cálculo numérico de precisión
      }
    }
  } else if (Number.isFinite(directVal)) {
    steps.push({
      title: '1. Sustitución Directa (Función Continua en el Punto)',
      detail: 'La función está definida y es continua en el punto de evaluación, por lo que basta con sustituir x:',
      latex: `f(${ptTex}) = ${formatNumberToTex(directVal)}`
    });
  } else {
    steps.push({
      title: '1. Análisis Asintótico y Comportamiento en el Entorno',
      detail: `Se analiza la tendencia de la función en vecindades próximas a x → ${ptStr}.`,
      latex: `\\lim_{x \\to ${ptTex}} \\left(${fTex}\\right)`
    });
  }

  // Cálculo final (lateral o bilateral)
  let finalVal = NaN;
  let badge = indet ? `Indeterminación ${indet.type}` : 'Evaluación Directa';

  if (dir === 'right' || dir === 'left') {
    finalVal = numericLimitOneSided(compiled, target, dir);
    const sideSym = dir === 'right' ? '^{+}' : '^{-}';
    steps.push({
      title: `Cálculo Lateral (${dir === 'right' ? 'por la derecha' : 'por la izquierda'})`,
      detail: `Evaluando valores arbitrariamente cercanos a ${ptStr}${dir === 'right' ? ' mayores que a' : ' menores que a'}:`,
      latex: `\\lim_{x \\to ${ptTex}${sideSym}} f(x) = ${formatNumberToTex(finalVal)}`
    });
  } else if (target === Infinity || target === -Infinity) {
    finalVal = numericLimitOneSided(compiled, target, 'right');
    steps.push({
      title: 'Comportamiento en el Infinito',
      detail: 'Evaluando el crecimiento asintótico de la función:',
      latex: `\\lim_{x \\to ${ptTex}} f(x) = ${formatNumberToTex(finalVal)}`
    });
  } else {
    // Bilateral en punto finito: verificar ambos límites laterales
    const leftVal = numericLimitOneSided(compiled, target, 'left');
    const rightVal = numericLimitOneSided(compiled, target, 'right');

    const bothFiniteEqual = Number.isFinite(leftVal) && Number.isFinite(rightVal) && Math.abs(leftVal - rightVal) < 1e-4;
    const bothSameInf = (leftVal === Infinity && rightVal === Infinity) || (leftVal === -Infinity && rightVal === -Infinity);

    if (bothFiniteEqual || bothSameInf) {
      finalVal = rightVal;
      if (indet || Number.isNaN(directVal)) {
        steps.push({
          title: 'Verificación de Existencia (Límites Laterales)',
          detail: 'Los límites por izquierda y derecha coinciden:',
          latex: `\\lim_{x \\to ${ptTex}^{-}} f(x) = \\lim_{x \\to ${ptTex}^{+}} f(x) = ${formatNumberToTex(finalVal)}`
        });
      }
    } else {
      finalVal = NaN;
      badge = 'Límites Laterales Distintos';
      steps.push({
        title: 'Discrepancia de Límites Laterales',
        detail: 'El límite por la izquierda y el límite por la derecha no coinciden, por lo que el límite bilateral no existe:',
        latex: `\\lim_{x \\to ${ptTex}^{-}} f(x) = ${formatNumberToTex(leftVal)} \\;\\neq\\; \\lim_{x \\to ${ptTex}^{+}} f(x) = ${formatNumberToTex(rightVal)}`
      });
    }
  }

  const sideAnnotation = dir === 'right' ? '^{+}' : dir === 'left' ? '^{-}' : '';
  const finalLatex = `\\lim_{x \\to ${ptTex}${sideAnnotation}} \\left(${fTex}\\right) = ${formatNumberToTex(finalVal)}`;
  const approxText = Number.isFinite(finalVal) ? `Valor decimal exacto/aprox: ${finalVal}` : '';

  return {
    heading: 'Resolución del Límite',
    subtitle: 'Análisis de Límites e Indeterminaciones',
    badge,
    finalLatex,
    approxText,
    steps
  };
}

// ==========================================
// MOTOR SIMBÓLICO DE DERIVADAS Y REGLAS
// ==========================================
function analyzeDerivativeRules(node, rulesSet) {
  if (!node) return;

  if (node.isOperatorNode) {
    if (node.op === '+' || node.op === '-') {
      rulesSet.add({
        name: 'Regla de la Suma / Resta',
        formula: '\\frac{d}{dx}[u \\pm v] = u\' \\pm v\'',
        desc: 'La derivada de una suma o diferencia es la suma o diferencia de sus derivadas.'
      });
    } else if (node.op === '*') {
      const hasX0 = node.args[0].toString().includes('x');
      const hasX1 = node.args[1].toString().includes('x');
      if (hasX0 && hasX1) {
        rulesSet.add({
          name: 'Regla del Producto',
          formula: '\\frac{d}{dx}[u \\cdot v] = u\'\\cdot v + u\\cdot v\'',
          desc: 'Se aplica al multiplicar dos funciones dependientes de x.'
        });
      } else {
        rulesSet.add({
          name: 'Regla del Múltiplo Constante',
          formula: '\\frac{d}{dx}[c \\cdot u] = c \\cdot u\'',
          desc: 'Las constantes multiplicativas salen fuera del operador diferencial.'
        });
      }
    } else if (node.op === '/') {
      const hasX1 = node.args[1].toString().includes('x');
      if (hasX1) {
        rulesSet.add({
          name: 'Regla del Cociente',
          formula: '\\frac{d}{dx}\\left[\\frac{u}{v}\\right] = \\frac{u\'\\cdot v - u\\cdot v\'}{v^2}',
          desc: 'Derivada del numerador por denominador menos numerador por derivada del denominador, sobre denominador al cuadrado.'
        });
      }
    } else if (node.op === '^') {
      const baseHasX = node.args[0].toString().includes('x');
      const expHasX = node.args[1].toString().includes('x');
      if (baseHasX && !expHasX) {
        rulesSet.add({
          name: 'Regla de la Potencia',
          formula: '\\frac{d}{dx}[u^n] = n \\cdot u^{n-1} \\cdot u\'',
          desc: 'Se baja el exponente multiplicando y se resta 1 al exponente original.'
        });
        if (node.args[0].toString() !== 'x') {
          rulesSet.add({
            name: 'Regla de la Cadena',
            formula: '\\frac{d}{dx}[f(g(x))] = f\'(g(x)) \\cdot g\'(x)',
            desc: 'Derivada de la función exterior evaluada en la interior, multiplicada por la derivada interna.'
          });
        }
      } else if (!baseHasX && expHasX) {
        rulesSet.add({
          name: 'Regla Exponencial General',
          formula: '\\frac{d}{dx}[a^u] = a^u \\cdot \\ln(a) \\cdot u\'',
          desc: 'Derivada de una constante elevada a una función de x.'
        });
      } else if (baseHasX && expHasX) {
        rulesSet.add({
          name: 'Derivación Logarítmica (u^v)',
          formula: '\\frac{d}{dx}[u^v] = u^v \\left(v\'\\ln u + \\frac{v\\cdot u\'}{u}\\right)',
          desc: 'Cuando tanto la base como el exponente contienen x.'
        });
      }
    }
  } else if (node.isFunctionNode) {
    const fn = node.fn.name;
    const argStr = node.args[0] ? node.args[0].toString() : '';
    const isComposite = argStr !== 'x' && argStr.includes('x');

    const fnRules = {
      sin: { name: 'Derivada del Seno', formula: '\\frac{d}{dx}[\\sin(u)] = \\cos(u)\\cdot u\'', desc: 'La derivada del seno es el coseno.' },
      cos: { name: 'Derivada del Coseno', formula: '\\frac{d}{dx}[\\cos(u)] = -\\sin(u)\\cdot u\'', desc: 'La derivada del coseno es menos seno.' },
      tan: { name: 'Derivada de la Tangente', formula: '\\frac{d}{dx}[\\tan(u)] = \\sec^2(u)\\cdot u\'', desc: 'La derivada de la tangente es secante al cuadrado.' },
      log: { name: 'Derivada del Logaritmo Natural', formula: '\\frac{d}{dx}[\\ln(u)] = \\frac{u\'}{u}', desc: 'Derivada del argumento dividida entre el argumento.' },
      exp: { name: 'Derivada Exponencial Natural', formula: '\\frac{d}{dx}[e^u] = e^u \\cdot u\'', desc: 'La función exponencial mantiene su forma multiplicada por la derivada del exponente.' },
      sqrt: { name: 'Derivada de Raíz Cuadrada', formula: '\\frac{d}{dx}[\\sqrt{u}] = \\frac{u\'}{2\\sqrt{u}}', desc: 'Caso particular de potencia con exponente 1/2.' },
      asin: { name: 'Derivada de Arcoseno', formula: '\\frac{d}{dx}[\\arcsin(u)] = \\frac{u\'}{\\sqrt{1-u^2}}', desc: 'Derivada de función trigonométrica inversa.' },
      acos: { name: 'Derivada de Arcocoseno', formula: '\\frac{d}{dx}[\\arccos(u)] = -\\frac{u\'}{\\sqrt{1-u^2}}', desc: 'Derivada de función trigonométrica inversa.' },
      atan: { name: 'Derivada de Arcotangente', formula: '\\frac{d}{dx}[\\arctan(u)] = \\frac{u\'}{1+u^2}', desc: 'Derivada de función trigonométrica inversa.' }
    };

    if (fnRules[fn]) {
      rulesSet.add(fnRules[fn]);
    }

    if (isComposite) {
      rulesSet.add({
        name: 'Regla de la Cadena',
        formula: '\\frac{d}{dx}[f(g(x))] = f\'(g(x)) \\cdot g\'(x)',
        desc: `Se detectó composición interna en g(x) = ${argStr}.`
      });
    }
  } else if (node.isSymbolNode && node.name === 'x') {
    rulesSet.add({
      name: 'Regla de la Identidad',
      formula: '\\frac{d}{dx}[x] = 1',
      desc: 'La derivada de la variable independiente respecto a sí misma es 1.'
    });
  } else if (node.isConstantNode) {
    rulesSet.add({
      name: 'Regla de la Constante',
      formula: '\\frac{d}{dx}[c] = 0',
      desc: 'La derivada de cualquier término constante es cero.'
    });
  }

  if (node.args) {
    node.args.forEach(child => analyzeDerivativeRules(child, rulesSet));
  }
}

function solveDerivative(rawExpr, orderStr, evalStr) {
  const order = parseInt(orderStr, 10);
  const norm = normalizeExpr(rawExpr);
  const originalNode = math.parse(norm);
  const steps = [];

  // Detectar reglas aplicadas sobre la expresión original
  const rulesMap = new Map();
  const tempSet = new Set();
  analyzeDerivativeRules(originalNode, tempSet);
  tempSet.forEach(r => rulesMap.set(r.name, r));

  steps.push({
    title: '1. Reglas de Derivación Identificadas en la Estructura',
    detail: 'Al analizar el árbol sintáctico de f(x), intervienen las siguientes reglas:',
    rules: Array.from(rulesMap.values())
  });

  let currentNode = originalNode;
  let rawDerivativeNode = originalNode;

  for (let i = 1; i <= order; i++) {
    rawDerivativeNode = math.derivative(currentNode, 'x', { simplify: false });
    const simplifiedNode = math.simplify(rawDerivativeNode);
    const primeMarks = "'".repeat(i);

    steps.push({
      title: `${i + 1}. Cálculo de la ${i}.ª Derivada f${primeMarks}(x)`,
      detail: 'Aplicación directa de las reglas seguida de simplificación algebraica:',
      latex: `\\begin{aligned} f${primeMarks}(x)_{\\text{directa}} &= ${rawDerivativeNode.toTex()} \\\\[6pt] f${primeMarks}(x)_{\\text{simplificada}} &= ${simplifiedNode.toTex()} \\end{aligned}`
    });

    currentNode = simplifiedNode;
  }

  const primeFinal = "'".repeat(order);
  const finalTex = `f${primeFinal}(x) = ${currentNode.toTex()}`;
  let approxText = '';

  if (evalStr && evalStr.trim() !== '') {
    try {
      const xVal = math.evaluate(evalStr.trim());
      const yVal = currentNode.compile().evaluate({ x: xVal });
      approxText = `Evaluado en x = ${evalStr}: f${primeFinal}(${evalStr}) = ${formatNumberToTex(yVal)} (${yVal})`;
    } catch {
      approxText = 'No se pudo evaluar numéricamente en el punto indicado.';
    }
  }

  return {
    heading: `Cálculo de la ${order}.ª Derivada`,
    subtitle: 'Diferenciación Simbólica y Reglas',
    badge: `${rulesMap.size} Regla(s) Aplicada(s)`,
    finalLatex: finalTex,
    approxText,
    steps
  };
}

// ==========================================
// ORQUESTADOR Y RENDERIZADO EN PANTALLA
// ==========================================
function calculate() {
  const rawExpr = funcInput.value.trim();
  const finalLatexEl = document.getElementById('final-result-latex');
  const finalApproxEl = document.getElementById('final-result-approx');
  const stepsContainer = document.getElementById('steps-container');
  const badgeContainer = document.getElementById('badge-container');

  if (!rawExpr) {
    finalLatexEl.innerHTML = '<span class="text-rose-400 text-base">Por favor, introduce una función matemática.</span>';
    stepsContainer.innerHTML = '';
    return;
  }

  try {
    const result = currentMode === 'limits'
      ? solveLimit(rawExpr, limitPointInput.value || '0', limitDirSelect.value)
      : solveDerivative(rawExpr, derivOrderSelect.value, derivEvalInput.value);

    document.getElementById('result-heading').textContent = result.heading;
    document.getElementById('result-subtitle').textContent = result.subtitle;
    badgeContainer.innerHTML = `<span class="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${result.badge}</span>`;

    katex.render(result.finalLatex, finalLatexEl, { throwOnError: false, displayMode: true });
    finalApproxEl.textContent = result.approxText;

    stepsContainer.innerHTML = '';
    result.steps.forEach(step => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-950/80 border border-slate-800/90';

      let html = `<h4 class="text-sm font-semibold text-emerald-300 mb-1">${step.title}</h4>`;
      html += `<p class="text-xs text-slate-400 mb-2 leading-relaxed">${step.detail}</p>`;

      if (step.rules && step.rules.length > 0) {
        html += `<div class="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">`;
        step.rules.forEach((r, idx) => {
          html += `
            <div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
              <div class="text-xs font-semibold text-white mb-1">${r.name}</div>
              <div id="rule-tex-${idx}" class="text-xs text-emerald-300 overflow-x-auto py-1"></div>
              <div class="text-[11px] text-slate-400 mt-1">${r.desc}</div>
            </div>
          `;
        });
        html += `</div>`;
      }

      if (step.latex) {
        html += `<div class="step-tex mt-2 p-2.5 rounded-lg bg-slate-900/90 overflow-x-auto text-slate-200"></div>`;
      }

      card.innerHTML = html;
      stepsContainer.appendChild(card);

      if (step.latex) {
        const texTarget = card.querySelector('.step-tex');
        katex.render(step.latex, texTarget, { throwOnError: false, displayMode: true });
      }

      if (step.rules) {
        step.rules.forEach((r, idx) => {
          const rTarget = card.querySelector(`#rule-tex-${idx}`);
          if (rTarget) katex.render(r.formula, rTarget, { throwOnError: false, displayMode: false });
        });
      }
    });
  } catch (err) {
    badgeContainer.innerHTML = `<span class="text-xs font-semibold px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">Error de Sintaxis</span>`;
    finalLatexEl.innerHTML = `<span class="text-rose-400 text-base">No se pudo interpretar la expresión: ${err.message}</span>`;
    finalApproxEl.textContent = 'Verifica que los paréntesis estén cerrados y usa * para multiplicar (ej. 2*x).';
    stepsContainer.innerHTML = '';
  }
}

// Inicialización al cargar la página
renderExamples();
updatePreview();
calculate();
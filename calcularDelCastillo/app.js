const pantallaEl = document.getElementById("pantalla");
const historialEl = document.getElementById("historial");
const teclas = document.querySelectorAll(".key");

const LOCALE = "es-PE";
const MAX_DIGITOS = 15;

const SIMBOLOS = {
  "/": "÷",
  "*": "×",
  "-": "−",
  "+": "+",
};

const estado = {
  actual: "0",
  anterior: null,
  operador: null,
  simboloOperador: "",
  esperandoSegundoNumero: false,
  esError: false,
  expresionFinal: "",
};

function limpiarDecimales(num) {
  return Number(parseFloat(num.toPrecision(12)));
}

function formatearSalida(valor) {
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    return String(valor);
  }
  const limpio = limpiarDecimales(valor);
  const [entero, decimal] = String(limpio).split(".");
  const enteroFormateado = Number(entero).toLocaleString(LOCALE);
  return decimal ? `${enteroFormateado}.${decimal}` : enteroFormateado;
}

function obtenerTextoHistorial() {
  if (estado.expresionFinal) return estado.expresionFinal;
  if (estado.anterior !== null && estado.operador) {
    return `${formatearSalida(estado.anterior)} ${estado.simboloOperador}`;
  }
  return "";
}

function renderizar() {
  pantallaEl.classList.toggle("es-error", estado.esError);

  if (estado.esError) {
    pantallaEl.value = estado.actual;
    historialEl.textContent = obtenerTextoHistorial();
    return;
  }

  if (estado.actual.endsWith(".")) {
    const parteEntera = estado.actual.slice(0, -1) || "0";
    pantallaEl.value = `${Number(parteEntera).toLocaleString(LOCALE)}.`;
  } else {
    const num = Number(estado.actual);
    pantallaEl.value = Number.isNaN(num) ? estado.actual : formatearSalida(num);
  }

  historialEl.textContent = obtenerTextoHistorial();
}

function establecerError(mensaje, expresion = "") {
  estado.actual = mensaje;
  estado.anterior = null;
  estado.operador = null;
  estado.simboloOperador = "";
  estado.esperandoSegundoNumero = false;
  estado.esError = true;
  estado.expresionFinal = expresion;
  renderizar();
}

function resetearTodo() {
  estado.actual = "0";
  estado.anterior = null;
  estado.operador = null;
  estado.simboloOperador = "";
  estado.esperandoSegundoNumero = false;
  estado.esError = false;
  estado.expresionFinal = "";
  renderizar();
}

function ingresarDigito(digito) {
  if (estado.esError) resetearTodo();
  estado.expresionFinal = "";

  if (estado.esperandoSegundoNumero) {
    estado.actual = digito === "." ? "0." : digito;
    estado.esperandoSegundoNumero = false;
    renderizar();
    return;
  }

  if (digito === ".") {
    if (!estado.actual.includes(".")) estado.actual += ".";
    renderizar();
    return;
  }

  const cantidadDigitos = estado.actual.replace(/[^0-9]/g, "").length;
  if (estado.actual === "0") {
    estado.actual = digito;
  } else if (cantidadDigitos < MAX_DIGITOS) {
    estado.actual += digito;
  }

  renderizar();
}

function calcularOperacion(a, b, op) {
  let resultado;
  switch (op) {
    case "+":
      resultado = a + b;
      break;
    case "-":
      resultado = a - b;
      break;
    case "*":
      resultado = a * b;
      break;
    case "/":
      if (b === 0) return { error: "No se puede dividir entre 0" };
      resultado = a / b;
      break;
    default:
      return b;
  }

  if (!Number.isFinite(resultado)) {
    return { error: "Número fuera de rango" };
  }
  return limpiarDecimales(resultado);
}

function seleccionarOperador(op, simbolo) {
  if (estado.esError) return;
  estado.expresionFinal = "";

  const valorActualNum = parseFloat(estado.actual);

  if (estado.anterior === null) {
    estado.anterior = valorActualNum;
  } else if (!estado.esperandoSegundoNumero && estado.operador) {
    const resultado = calcularOperacion(estado.anterior, valorActualNum, estado.operador);
    if (resultado?.error) {
      establecerError(resultado.error);
      return;
    }
    estado.anterior = resultado;
    estado.actual = String(resultado);
  }

  estado.operador = op;
  estado.simboloOperador = simbolo || SIMBOLOS[op] || op;
  estado.esperandoSegundoNumero = true;
  renderizar();
}

function calcularResultado() {
  if (estado.esError || estado.operador === null || estado.anterior === null) return;

  const segundoNum = parseFloat(estado.actual);
  const expresionCompleta = `${formatearSalida(estado.anterior)} ${estado.simboloOperador} ${formatearSalida(segundoNum)} =`;
  const resultado = calcularOperacion(estado.anterior, segundoNum, estado.operador);

  if (resultado?.error) {
    establecerError(resultado.error, expresionCompleta);
    return;
  }

  estado.actual = String(resultado);
  estado.anterior = null;
  estado.operador = null;
  estado.simboloOperador = "";
  estado.esperandoSegundoNumero = true;
  estado.expresionFinal = expresionCompleta;
  renderizar();
}

function cambiarSigno() {
  if (estado.esError || estado.actual === "0") return;
  estado.expresionFinal = "";
  estado.actual = estado.actual.startsWith("-")
    ? estado.actual.slice(1)
    : `-${estado.actual}`;
  renderizar();
}

function aplicarPorcentaje() {
  if (estado.esError) return;
  estado.expresionFinal = "";
  const actualNum = parseFloat(estado.actual);

  const esSumaOResta = estado.anterior !== null && (estado.operador === "+" || estado.operador === "-");
  const valorCalculado = esSumaOResta
    ? (estado.anterior * actualNum) / 100
    : actualNum / 100;

  estado.actual = String(limpiarDecimales(valorCalculado));
  renderizar();
}

function borrarUltimoDigito() {
  if (estado.esError) {
    resetearTodo();
    return;
  }
  if (estado.esperandoSegundoNumero) return;

  const esUltimoDigito =
    estado.actual.length <= 1 || (estado.actual.length === 2 && estado.actual.startsWith("-"));

  estado.actual = esUltimoDigito ? "0" : estado.actual.slice(0, -1);
  renderizar();
}

const ACCIONES = {
  limpiar: resetearTodo,
  signo: cambiarSigno,
  porcentaje: aplicarPorcentaje,
  borrar: borrarUltimoDigito,
  calcular: calcularResultado,
};

teclas.forEach((tecla) => {
  tecla.addEventListener("click", () => {
    const { valor, accion, simbolo } = tecla.dataset;

    if (accion && ACCIONES[accion]) ACCIONES[accion]();
    else if (tecla.classList.contains("key-op")) seleccionarOperador(valor, simbolo);
    else if (valor) ingresarDigito(valor);
  });
});

function resaltarTeclaFisica(selector) {
  const btn = document.querySelector(selector);
  if (!btn) return;
  btn.classList.add("active-key");
  setTimeout(() => btn.classList.remove("active-key"), 120);
}

document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;

  if (/^[0-9]$/.test(e.key)) {
    resaltarTeclaFisica(`.key-num[data-valor="${e.key}"]`);
    ingresarDigito(e.key);
  } else if (e.key === "." || e.key === ",") {
    resaltarTeclaFisica(`.key-num[data-valor="."]`);
    ingresarDigito(".");
  } else if (SIMBOLOS[e.key]) {
    e.preventDefault();
    resaltarTeclaFisica(`.key-op[data-valor="${e.key}"]`);
    seleccionarOperador(e.key, SIMBOLOS[e.key]);
  } else if (e.key === "Enter" || e.key === "=") {
    e.preventDefault();
    resaltarTeclaFisica(`.key-eq[data-accion="calcular"]`);
    calcularResultado();
  } else if (e.key === "Backspace") {
    resaltarTeclaFisica(`.key-fn[data-accion="borrar"]`);
    borrarUltimoDigito();
  } else if (e.key === "Escape" || e.key.toLowerCase() === "c") {
    resaltarTeclaFisica(`.key-fn[data-accion="limpiar"]`);
    resetearTodo();
  } else if (e.key === "%") {
    resaltarTeclaFisica(`.key-fn[data-accion="porcentaje"]`);
    aplicarPorcentaje();
  }
});

renderizar();
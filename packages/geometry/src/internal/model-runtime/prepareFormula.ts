import type { IAutoMovieModelCouplingFormula } from "@automovie/interface";

import {
  acosBinary64,
  adjacentFloat64,
  asinBinary64,
  atanBinary64,
  cosBinary64,
  expBinary64,
  logBinary64,
  powBinary64,
  sinBinary64,
  tanBinary64,
} from "../binary64/binary64Operations";
import { modelFunction } from "../model-draw/modelFunction";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import type { IFormulaEnclosure } from "./IFormulaEnclosure";
import type { IPreparedFormula } from "./IPreparedFormula";

type Term = IAutoMovieModelCouplingFormula.ITerm;
type Op = IAutoMovieModelCouplingFormula.IArithmetic["type"];
type Fn = IAutoMovieModelCouplingFormula.IFunction["type"];

type Node =
  | { readonly kind: "const"; readonly value: number }
  | { readonly kind: "leader" }
  | { readonly kind: "binary"; readonly op: Op; readonly left: Node; readonly right: Node }
  | { readonly kind: "unary"; readonly fn: Fn; readonly of: Node };

/**
 * Compile a coupling formula AST once into a folded evaluator with affine detection
 * and outward-rounded value/derivative/domain interval enclosure.
 */
export function prepareFormula(term: Term): IPreparedFormula {
  const root: Node = compile(term);
  return {
    affine: isAffine(root),
    read: (leader: number): number => evaluate(root, leader),
    enclose: (lo: number, hi: number): IFormulaEnclosure =>
      encloseNode(root, lo, hi),
  };
}

function compile(term: Term): Node {
  if (typeof term === "number") return { kind: "const", value: term };
  if (term === "leader") return { kind: "leader" };
  if (term === "copy") return { kind: "const", value: 0 };
  if ("of" in term) {
    const fn: Fn = term.type;
    const inner: Node = compile(term.of);
    if (inner.kind === "const")
      return { kind: "const", value: applyUnary(fn, inner.value) };
    return { kind: "unary", fn, of: inner };
  }
  const op: Op = term.type;
  const left: Node = compile(term.left);
  const right: Node = compile(term.right);
  if (left.kind === "const" && right.kind === "const")
    return { kind: "const", value: applyBinary(op, left.value, right.value) };
  return { kind: "binary", op, left, right };
}

function isAffine(node: Node): boolean {
  switch (node.kind) {
    case "const":
    case "leader":
      return true;
    case "unary":
      return false;
    case "binary":
      if (node.op === "+" || node.op === "-")
        return isAffine(node.left) && isAffine(node.right);
      if (node.op === "*")
        return (
          (node.left.kind === "const" && isAffine(node.right)) ||
          (node.right.kind === "const" && isAffine(node.left))
        );
      if (node.op === "/")
        return (
          node.right.kind === "const" &&
          node.right.value !== 0 &&
          isAffine(node.left)
        );
      return false;
  }
}

function applyUnary(fn: Fn, value: number): number {
  const result: number = modelFunction(fn, { value }).value;
  // Function evaluation can overflow binary64.
  if (Math.abs(result) === Infinity)
    throw new RangeError("Dimension arithmetic overflowed");
  return result;
}

function applyBinary(op: Op, a: number, b: number): number {
  let value: number;
  switch (op) {
    case "+":
      value = a + b;
      break;
    case "-":
      value = a - b;
      break;
    case "min":
      value = Math.min(a, b);
      break;
    case "max":
      value = Math.max(a, b);
      break;
    case "*":
      value = a * b;
      break;
    case "/":
      if (!b) throw new RangeError("A dimension divisor is zero");
      value = a / b;
      break;
    case "^":
      if (a < 0 && !Number.isInteger(b))
        throw new RangeError(`${a} has no power of ${b}`);
      value = powBinary64(a, b);
      break;
  }
  // Binary operation can overflow binary64.
  if (Math.abs(value) === Infinity)
    throw new RangeError("Dimension arithmetic overflowed");
  return value;
}

function evaluate(node: Node, leader: number): number {
  switch (node.kind) {
    case "const":
      return node.value;
    case "leader":
      return leader;
    case "unary":
      return applyUnary(node.fn, evaluate(node.of, leader));
    case "binary":
      return applyBinary(
        node.op,
        evaluate(node.left, leader),
        evaluate(node.right, leader),
      );
  }
}

const UNCERTAIN: IFormulaEnclosure = {
  domain: "uncertain",
  lo: -Infinity,
  hi: Infinity,
  dLo: -Infinity,
  dHi: Infinity,
};

function invalid(reason: string): IFormulaEnclosure {
  return {
    domain: "undefined",
    lo: -Infinity,
    hi: Infinity,
    dLo: -Infinity,
    dHi: Infinity,
    reason,
  };
}

function valid(
  lo: number,
  hi: number,
  dLo: number,
  dHi: number,
): IFormulaEnclosure {
  // Outward steps on extreme values can overflow to Infinity.
  if (lo === -Infinity || hi === Infinity || lo > hi) return UNCERTAIN;
  const dl: number = dLo <= dHi ? dLo : -Infinity;
  const dh: number = dLo <= dHi ? dHi : Infinity;
  return { domain: "valid", lo, hi, dLo: dl, dHi: dh };
}

function addI(
  aLo: number,
  aHi: number,
  bLo: number,
  bHi: number,
): readonly [number, number] {
  if (
    aLo === -Infinity ||
    aHi === Infinity ||
    bLo === -Infinity ||
    bHi === Infinity
  )
    return [-Infinity, Infinity];
  return [adjacentFloat64(aLo + bLo, false), adjacentFloat64(aHi + bHi, true)];
}

function subI(
  aLo: number,
  aHi: number,
  bLo: number,
  bHi: number,
): readonly [number, number] {
  if (
    aLo === -Infinity ||
    aHi === Infinity ||
    bLo === -Infinity ||
    bHi === Infinity
  )
    return [-Infinity, Infinity];
  return [adjacentFloat64(aLo - bHi, false), adjacentFloat64(aHi - bLo, true)];
}

function mulI(
  aLo: number,
  aHi: number,
  bLo: number,
  bHi: number,
): readonly [number, number] {
  if (aLo === 0 && aHi === 0) return [0, 0];
  if (bLo === 0 && bHi === 0) return [0, 0];
  if (
    aLo === -Infinity ||
    aHi === Infinity ||
    bLo === -Infinity ||
    bHi === Infinity
  )
    return [-Infinity, Infinity];
  const p0: number = aLo * bLo;
  const p1: number = aLo * bHi;
  const p2: number = aHi * bLo;
  const p3: number = aHi * bHi;
  return [
    adjacentFloat64(Math.min(p0, p1, p2, p3), false),
    adjacentFloat64(Math.max(p0, p1, p2, p3), true),
  ];
}

function divPosI(
  aLo: number,
  aHi: number,
  bLo: number,
  bHi: number,
): readonly [number, number] {
  if (
    aLo === -Infinity ||
    aHi === Infinity ||
    bLo === -Infinity ||
    bHi === Infinity ||
    bLo <= 0
  )
    return [-Infinity, Infinity];
  const q0: number = aLo / bLo;
  const q1: number = aLo / bHi;
  const q2: number = aHi / bLo;
  const q3: number = aHi / bHi;
  return [
    adjacentFloat64(Math.min(q0, q1, q2, q3), false),
    adjacentFloat64(Math.max(q0, q1, q2, q3), true),
  ];
}

function divI(
  aLo: number,
  aHi: number,
  bLo: number,
  bHi: number,
): readonly [number, number] {
  if (bLo > 0) return divPosI(aLo, aHi, bLo, bHi);
  if (bHi < 0) return divPosI(-aHi, -aLo, -bHi, -bLo);
  return [-Infinity, Infinity];
}

function widenTrig(lo: number, hi: number): readonly [number, number] {
  const pad: number = 8 * Number.EPSILON;
  return [Math.max(-1, lo - pad), Math.min(1, hi + pad)];
}

function sinRange(lo: number, hi: number): readonly [number, number] {
  if (hi - lo >= 360) return [-1, 1];
  const s0: number = sinBinary64((lo % 360) * DEG2RAD);
  const s1: number = sinBinary64((hi % 360) * DEG2RAD);
  let rLo: number = Math.min(s0, s1);
  let rHi: number = Math.max(s0, s1);
  const hasMax: boolean = Math.ceil((lo - 90) / 360) <= Math.floor((hi - 90) / 360);
  const hasMin: boolean = Math.ceil((lo - 270) / 360) <= Math.floor((hi - 270) / 360);
  const widened = widenTrig(rLo, rHi);
  rLo = hasMin ? -1 : widened[0];
  rHi = hasMax ? 1 : widened[1];
  return [rLo, rHi];
}

function cosRange(lo: number, hi: number): readonly [number, number] {
  if (hi - lo >= 360) return [-1, 1];
  const c0: number = cosBinary64((lo % 360) * DEG2RAD);
  const c1: number = cosBinary64((hi % 360) * DEG2RAD);
  let rLo: number = Math.min(c0, c1);
  let rHi: number = Math.max(c0, c1);
  const hasMax: boolean = Math.ceil(lo / 360) <= Math.floor(hi / 360);
  const hasMin: boolean = Math.ceil((lo - 180) / 360) <= Math.floor((hi - 180) / 360);
  const widened = widenTrig(rLo, rHi);
  rLo = hasMin ? -1 : widened[0];
  rHi = hasMax ? 1 : widened[1];
  return [rLo, rHi];
}

function encloseNode(node: Node, xLo: number, xHi: number): IFormulaEnclosure {
  switch (node.kind) {
    case "const":
      return valid(node.value, node.value, 0, 0);
    case "leader":
      return valid(xLo, xHi, 1, 1);
    case "unary":
      return encloseUnary(node.fn, encloseNode(node.of, xLo, xHi));
    case "binary": {
      const a: IFormulaEnclosure = encloseNode(node.left, xLo, xHi);
      if (a.domain === "undefined") return a;
      const b: IFormulaEnclosure = encloseNode(node.right, xLo, xHi);
      if (b.domain === "undefined") return b;
      if (a.domain !== "valid" || b.domain !== "valid") return UNCERTAIN;
      return encloseBinary(node.op, a, b);
    }
  }
}

function encloseBinary(
  op: Op,
  a: IFormulaEnclosure,
  b: IFormulaEnclosure,
): IFormulaEnclosure {
  switch (op) {
    case "+": {
      const [lo, hi] = addI(a.lo, a.hi, b.lo, b.hi);
      const [dLo, dHi] = addI(a.dLo, a.dHi, b.dLo, b.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "-": {
      const [lo, hi] = subI(a.lo, a.hi, b.lo, b.hi);
      const [dLo, dHi] = subI(a.dLo, a.dHi, b.dLo, b.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "*": {
      const [lo, hi] = mulI(a.lo, a.hi, b.lo, b.hi);
      const [t1Lo, t1Hi] = mulI(a.dLo, a.dHi, b.lo, b.hi);
      const [t2Lo, t2Hi] = mulI(a.lo, a.hi, b.dLo, b.dHi);
      const [dLo, dHi] = addI(t1Lo, t1Hi, t2Lo, t2Hi);
      return valid(lo, hi, dLo, dHi);
    }
    case "/": {
      if (b.lo === 0 && b.hi === 0) return invalid("A dimension divisor is zero");
      if (b.lo <= 0 && b.hi >= 0) return UNCERTAIN;
      const [lo, hi] = divI(a.lo, a.hi, b.lo, b.hi);
      const [n1Lo, n1Hi] = mulI(a.dLo, a.dHi, b.lo, b.hi);
      const [n2Lo, n2Hi] = mulI(a.lo, a.hi, b.dLo, b.dHi);
      const [numLo, numHi] = subI(n1Lo, n1Hi, n2Lo, n2Hi);
      const [denLo, denHi] = mulI(b.lo, b.hi, b.lo, b.hi);
      const [dLo, dHi] = divPosI(numLo, numHi, Math.max(0, denLo), denHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "min": {
      const lo: number = Math.min(a.lo, b.lo);
      const hi: number = Math.min(a.hi, b.hi);
      const dLo: number =
        a.hi <= b.lo ? a.dLo : b.hi <= a.lo ? b.dLo : Math.min(a.dLo, b.dLo);
      const dHi: number =
        a.hi <= b.lo ? a.dHi : b.hi <= a.lo ? b.dHi : Math.max(a.dHi, b.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "max": {
      const lo: number = Math.max(a.lo, b.lo);
      const hi: number = Math.max(a.hi, b.hi);
      const dLo: number =
        a.lo >= b.hi ? a.dLo : b.lo >= a.hi ? b.dLo : Math.min(a.dLo, b.dLo);
      const dHi: number =
        a.lo >= b.hi ? a.dHi : b.lo >= a.hi ? b.dHi : Math.max(a.dHi, b.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "^": {
      if (b.lo === b.hi && Number.isInteger(b.lo)) {
        const k: number = b.lo;
        if (k === 0) return valid(1, 1, 0, 0);
        if (k < 0 && a.lo === 0 && a.hi === 0)
          return invalid("A dimension divisor is zero");
        if (k < 0 && a.lo <= 0 && a.hi >= 0) return UNCERTAIN;
        const pLo: number = powBinary64(a.lo, k);
        const pHi: number = powBinary64(a.hi, k);
        let lo: number = Math.min(pLo, pHi);
        const hi: number = Math.max(pLo, pHi);
        if (k > 0 && k % 2 === 0 && a.lo <= 0 && a.hi >= 0) lo = 0;
        const loOut: number = adjacentFloat64(lo, false);
        const hiOut: number = adjacentFloat64(hi, true);
        if (k - 1 < 0 && a.lo <= 0 && a.hi >= 0)
          return valid(loOut, hiOut, -Infinity, Infinity);
        const dp0: number = powBinary64(a.lo, k - 1);
        const dp1: number = powBinary64(a.hi, k - 1);
        let qLo: number = Math.min(dp0, dp1);
        const qHi: number = Math.max(dp0, dp1);
        if (k - 1 > 0 && (k - 1) % 2 === 0 && a.lo <= 0 && a.hi >= 0) qLo = 0;
        const [kLo, kHi] = mulI(k, k, adjacentFloat64(qLo, false), adjacentFloat64(qHi, true));
        const [dLo, dHi] = mulI(kLo, kHi, a.dLo, a.dHi);
        return valid(loOut, hiOut, dLo, dHi);
      }
      if (a.hi < 0) return invalid(`${a.hi} has no power of ${b.lo}`);
      if (a.lo <= 0) return UNCERTAIN;
      const lnA: IFormulaEnclosure = encloseUnary("ln", a);
      if (lnA.domain !== "valid") return lnA;
      const prod: IFormulaEnclosure = encloseBinary("*", b, lnA);
      if (prod.domain !== "valid") return prod;
      return encloseUnary("exp", prod);
    }
  }
}

function encloseUnary(fn: Fn, u: IFormulaEnclosure): IFormulaEnclosure {
  if (u.domain !== "valid") return u;
  switch (fn) {
    case "sqrt": {
      if (u.hi < 0) return invalid(`${u.hi} has no sqrt`);
      if (u.lo < 0) return UNCERTAIN;
      const lo: number = Math.max(0, adjacentFloat64(Math.sqrt(u.lo), false));
      const hi: number = adjacentFloat64(Math.sqrt(u.hi), true);
      if (lo <= 0) return valid(lo, hi, -Infinity, Infinity);
      const [dLo, dHi] = divPosI(u.dLo, u.dHi, 2 * lo, 2 * hi);
      return valid(lo, hi, dLo, dHi);
    }
    case "cbrt": {
      const cbrt = (v: number): number =>
        v === 0 ? 0 : (v < 0 ? -1 : 1) * powBinary64(Math.abs(v), 1 / 3);
      const lo: number = adjacentFloat64(cbrt(u.lo), false);
      const hi: number = adjacentFloat64(cbrt(u.hi), true);
      if (lo <= 0 && hi >= 0) return valid(lo, hi, -Infinity, Infinity);
      const [sqLo, sqHi] = mulI(lo, hi, lo, hi);
      const [denLo, denHi] = mulI(3, 3, Math.max(0, sqLo), sqHi);
      const [dLo, dHi] = divPosI(u.dLo, u.dHi, Math.max(0, denLo), denHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "exp": {
      const lo: number = Math.max(0, adjacentFloat64(expBinary64(u.lo), false));
      const hi: number = adjacentFloat64(expBinary64(u.hi), true);
      const [dLo, dHi] = mulI(lo, hi, u.dLo, u.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "ln": {
      if (u.hi <= 0) return invalid(`${u.hi} has no ln`);
      if (u.lo <= 0) return UNCERTAIN;
      const lo: number = adjacentFloat64(logBinary64(u.lo), false);
      const hi: number = adjacentFloat64(logBinary64(u.hi), true);
      const [dLo, dHi] = divPosI(u.dLo, u.dHi, u.lo, u.hi);
      return valid(lo, hi, dLo, dHi);
    }
    case "sin": {
      const [lo, hi] = sinRange(u.lo, u.hi);
      const [cLo, cHi] = cosRange(u.lo, u.hi);
      const [sLo, sHi] = mulI(DEG2RAD, DEG2RAD, cLo, cHi);
      const [dLo, dHi] = mulI(sLo, sHi, u.dLo, u.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "cos": {
      const [lo, hi] = cosRange(u.lo, u.hi);
      const [sLo, sHi] = sinRange(u.lo, u.hi);
      const [mLo, mHi] = mulI(-DEG2RAD, -DEG2RAD, sLo, sHi);
      const [dLo, dHi] = mulI(mLo, mHi, u.dLo, u.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "tan": {
      if (
        u.hi - u.lo >= 180 ||
        Math.ceil((u.lo - 90) / 180) <= Math.floor((u.hi - 90) / 180)
      )
        return UNCERTAIN;
      const t0: number = tanBinary64((u.lo % 360) * DEG2RAD);
      const t1: number = tanBinary64((u.hi % 360) * DEG2RAD);
      const lo: number = adjacentFloat64(adjacentFloat64(Math.min(t0, t1), false), false);
      const hi: number = adjacentFloat64(adjacentFloat64(Math.max(t0, t1), true), true);
      const [sqLo, sqHi] = mulI(lo, hi, lo, hi);
      const [secLo, secHi] = addI(1, 1, Math.max(0, sqLo), sqHi);
      const [kLo, kHi] = mulI(DEG2RAD, DEG2RAD, secLo, secHi);
      const [dLo, dHi] = mulI(kLo, kHi, u.dLo, u.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "asin": {
      if (u.hi < -1 || u.lo > 1) return invalid(`${u.hi < -1 ? u.hi : u.lo} has no asin`);
      if (u.lo < -1 || u.hi > 1) return UNCERTAIN;
      const lo: number = Math.max(-90, adjacentFloat64(asinBinary64(u.lo) * RAD2DEG, false));
      const hi: number = Math.min(90, adjacentFloat64(asinBinary64(u.hi) * RAD2DEG, true));
      if (u.lo <= -1 || u.hi >= 1) return valid(lo, hi, -Infinity, Infinity);
      const [sqLo, sqHi] = mulI(u.lo, u.hi, u.lo, u.hi);
      const [oneMinusLo, oneMinusHi] = subI(1, 1, Math.max(0, sqLo), sqHi);
      if (oneMinusLo <= 0) return valid(lo, hi, -Infinity, Infinity);
      const denLo: number = adjacentFloat64(Math.sqrt(oneMinusLo), false);
      const denHi: number = adjacentFloat64(Math.sqrt(oneMinusHi), true);
      const [sLo, sHi] = divPosI(RAD2DEG, RAD2DEG, denLo, denHi);
      const [dLo, dHi] = mulI(sLo, sHi, u.dLo, u.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "acos": {
      if (u.hi < -1 || u.lo > 1) return invalid(`${u.hi < -1 ? u.hi : u.lo} has no acos`);
      if (u.lo < -1 || u.hi > 1) return UNCERTAIN;
      const lo: number = Math.max(0, adjacentFloat64(acosBinary64(u.hi) * RAD2DEG, false));
      const hi: number = Math.min(180, adjacentFloat64(acosBinary64(u.lo) * RAD2DEG, true));
      if (u.lo <= -1 || u.hi >= 1) return valid(lo, hi, -Infinity, Infinity);
      const [sqLo, sqHi] = mulI(u.lo, u.hi, u.lo, u.hi);
      const [oneMinusLo, oneMinusHi] = subI(1, 1, Math.max(0, sqLo), sqHi);
      if (oneMinusLo <= 0) return valid(lo, hi, -Infinity, Infinity);
      const denLo: number = adjacentFloat64(Math.sqrt(oneMinusLo), false);
      const denHi: number = adjacentFloat64(Math.sqrt(oneMinusHi), true);
      const [sLo, sHi] = divPosI(-RAD2DEG, -RAD2DEG, denLo, denHi);
      const [dLo, dHi] = mulI(sLo, sHi, u.dLo, u.dHi);
      return valid(lo, hi, dLo, dHi);
    }
    case "atan": {
      const lo: number = Math.max(-90, adjacentFloat64(atanBinary64(u.lo) * RAD2DEG, false));
      const hi: number = Math.min(90, adjacentFloat64(atanBinary64(u.hi) * RAD2DEG, true));
      const [sqLo, sqHi] = mulI(u.lo, u.hi, u.lo, u.hi);
      const [denLo, denHi] = addI(1, 1, Math.max(0, sqLo), sqHi);
      const [sLo, sHi] = divPosI(RAD2DEG, RAD2DEG, Math.max(1, denLo), denHi);
      const [dLo, dHi] = mulI(sLo, sHi, u.dLo, u.dHi);
      return valid(lo, hi, dLo, dHi);
    }
  }
}

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { SHEWCHUK_SPLITTER } from "../binary64/shewchuk/SHEWCHUK_SPLITTER";
import { shewchukScale } from "../binary64/shewchuk/shewchukScale";
import { shewchukSum } from "../binary64/shewchuk/shewchukSum";
import { cubicHullBounds } from "../cubic-piece/cubicHullBounds";
import { writeQuadraticRoots } from "../polynomial-roots/writeQuadraticRoots";
import type { ICubicRoots } from "./ICubicRoots";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "./motionKeyFraction";
import { encloseUnitPolynomialRoots } from "./solveUnitPolynomialRoots";
import type { IGridRoot } from "./solveUnitPolynomialRoots/IGridRoot";

const SAFE_MAX: number = powerOfTwo(200);
const EXACT_MIN: number = powerOfTwo(-150);
const EXACT_MAX: number = powerOfTwo(150);
const DD_EPS: number = Number.EPSILON;
const DD_FLOOR: number = powerOfTwo(-950);
const SPLIT: number = SHEWCHUK_SPLITTER;

// Synchronous module-level scratch buffers for the certified binary64 filter.
// No caller callbacks exist inside encloseCubicLevel, and every used slot is
// written before read on each invocation.
const QH: Float64Array = new Float64Array(4);
const QL: Float64Array = new Float64Array(4);
const QE: Float64Array = new Float64Array(4);
const DPH: Float64Array = new Float64Array(3);
const DPL: Float64Array = new Float64Array(3);
const DPE: Float64Array = new Float64Array(3);
const DDPH: Float64Array = new Float64Array(2);
const DDPL: Float64Array = new Float64Array(2);
const DDPE: Float64Array = new Float64Array(2);
const QUAD_OUT: Float64Array = new Float64Array(2);
const EVAL_OUT: Float64Array = new Float64Array(3);
const TERM_OUT: Float64Array = new Float64Array(3);
const CRIT_OUT: Float64Array = new Float64Array(3);
const EXP_A: Float64Array = new Float64Array(32);
const EXP_B: Float64Array = new Float64Array(32);
const EXP_T: Float64Array = new Float64Array(2);
const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/**
 * Signs and distinct roots of a cubic minus a level in local seconds.
 *
 * Differentiate the played curve in physical seconds to measureOrder, then
 * subtract the moving bound. With order one, differentiate the difference too.
 * A certified binary64 double-double filter resolves well-separated roots to
 * exact adjacent binary64 brackets; any uncertain sign, near-tangency, multiple
 * root or extreme exponent falls back immediately to exact BigInt Sturm
 * isolation.
 * Endpoint signs are separate from the open interval's Sturm counts.
 */
export function encloseCubicLevel(
  coefficients: Float64Array,
  seconds: number,
  level: number,
  offset: number = 0,
  order: 0 | 1 = 0,
  bound?: Float64Array,
  measureOrder: 0 | 1 | 2 = 0,
): ICubicRoots {
  const first: number = coefficients[offset + order]!;
  const sign: number = first < level ? -1 : first > level ? 1 : 0;
  if (
    measureOrder === 0 && bound === undefined && (seconds === 0 ||
      (coefficients[offset + 3] === 0 && coefficients[offset + 2] === 0 &&
        (order === 1 || coefficients[offset + 1] === 0)))
  )
    return { type: "constant", atStart: sign, afterStart: sign, atEnd: sign, interior: [] };
  if (seconds > 0 && order === 0 && measureOrder <= 1 &&
    (!bound || (bound[1] === 0 && bound[2] === 0 && bound[3] === 0))) {
    const hull = cubicHullBounds(coefficients, offset, seconds);
    const min: number = measureOrder === 0 ? hull.min : -hull.maxAbsRate;
    const max: number = measureOrder === 0 ? hull.max : hull.maxAbsRate;
    // A strict comparison against a rounded sum leaves at least one
    // representable step. Equality still needs the exact difference.
    const threshold: number = bound ? bound[0]! + level : level;
    if (threshold < min || threshold > max) {
      const away: number = threshold < min ? 1 : -1;
      const degree: number = coefficients[offset + 3] !== 0 ? 3
        : coefficients[offset + 2] !== 0 ? 2 : coefficients[offset + 1] !== 0 ? 1 : 0;
      return {
        type: degree <= measureOrder ? "constant" : degree === measureOrder + 1 ? "affine" : "polynomial",
        atStart: away, afterStart: away, atEnd: away, interior: [],
      };
    }
  }
  if (seconds > 0) {
    const fast: ICubicRoots | null = tryFastEncloseCubicLevel(
      coefficients, seconds, level, offset, order, bound, measureOrder,
    );
    if (fast !== null) return fast;
  }
  const coefficient = (degree: number): IMotionKeyFraction => {
    const power: number = degree + measureOrder;
    let term: IMotionKeyFraction = power <= 3
      ? toMotionKeyFraction(coefficients[offset + power]!)
      : MOTION_KEY_ZERO;
    for (let step: number = 0; step < measureOrder; ++step)
      term = scaleMotionKeyFraction(term, BigInt(power - step));
    return !bound || bound[degree] === 0
      ? term
      : subtractMotionKeyFractions(term, toMotionKeyFraction(bound[degree]!));
  };
  const initial: IMotionKeyFraction = subtractMotionKeyFractions(coefficient(order), toMotionKeyFraction(level));
  if (seconds === 0) {
    const at: number = initial.numerator < 0n ? -1 : initial.numerator > 0n ? 1 : 0;
    return { type: "constant", atStart: at, afterStart: at, atEnd: at, interior: [] };
  }
  const duration: IMotionKeyFraction = toMotionKeyFraction(seconds);
  const polynomial: IMotionKeyFraction[] = [initial];
  let power: IMotionKeyFraction = MOTION_KEY_ONE;
  let type: ICubicRoots["type"] = "constant";
  for (let degree: number = 1 + order; degree <= 3; ++degree) {
    power = multiplyMotionKeyFractions(power, duration);
    const term: IMotionKeyFraction = coefficient(degree);
    if (term.numerator !== 0n) type = degree - order === 1 ? "affine" : "polynomial";
    polynomial.push(multiplyMotionKeyFractions(
      order === 0 ? term : scaleMotionKeyFraction(term, BigInt(degree)),
      power,
    ));
  }
  return { type, ...encloseUnitPolynomialRoots(polynomial, 0, seconds, MOTION_KEY_ZERO, duration) };
}

/**
 * Certified double-double filter for enclosing cubic level crossings on `[0, seconds]`.
 * Returns `null` whenever any sign, degree, monotonicity, critical-point or
 * adjacent-bracket check is uncertain, delegating immediately to exact BigInt Sturm.
 */
function tryFastEncloseCubicLevel(
  coefficients: Float64Array,
  seconds: number,
  level: number,
  offset: number,
  order: 0 | 1,
  bound: Float64Array | undefined,
  measureOrder: 0 | 1 | 2,
): ICubicRoots | null {
  if (!(seconds > 0 && seconds <= SAFE_MAX)) return null;
  if (!(Math.abs(level) <= SAFE_MAX)) return null;
  const c0: number = coefficients[offset]!;
  const c1: number = coefficients[offset + 1]!;
  const c2: number = coefficients[offset + 2]!;
  const c3: number = coefficients[offset + 3]!;
  if (
    !(Math.abs(c0) <= SAFE_MAX && Math.abs(c1) <= SAFE_MAX &&
      Math.abs(c2) <= SAFE_MAX && Math.abs(c3) <= SAFE_MAX)
  ) return null;
  let b0: number = 0;
  let b1: number = 0;
  let b2: number = 0;
  let b3: number = 0;
  if (bound !== undefined) {
    if (order === 0) b0 = bound[0]!;
    b1 = bound[1]!;
    b2 = bound[2]!;
    b3 = bound[3]!;
    if (
      !(Math.abs(b0) <= SAFE_MAX && Math.abs(b1) <= SAFE_MAX &&
        Math.abs(b2) <= SAFE_MAX && Math.abs(b3) <= SAFE_MAX)
    ) return null;
  }

  // Assemble exact double-double coefficients of p(t) = q0 + q1*t + q2*t^2 + q3*t^3.
  if (bound === undefined && measureOrder === 0 && order === 0) {
    const s0: number = c0 - level;
    const bv0: number = s0 - c0;
    const e0: number = (c0 - (s0 - bv0)) + (-level - bv0);
    QH[0] = s0; QL[0] = e0; QE[0] = 0;
    QH[1] = c1; QL[1] = 0; QE[1] = 0;
    QH[2] = c2; QL[2] = 0; QE[2] = 0;
    QH[3] = c3; QL[3] = 0; QE[3] = 0;
  } else {
    const cArr0: number = c0;
    const cArr1: number = c1;
    const cArr2: number = c2;
    const cArr3: number = c3;
    const bArr0: number = b0;
    const bArr1: number = b1;
    const bArr2: number = b2;
    const bArr3: number = b3;
    for (let k: number = 0; k < 4; ++k) {
      const d: number = k + order;
      if (d > 3) {
        QH[k] = 0; QL[k] = 0; QE[k] = 0;
        continue;
      }
      const oScale: number = order === 0 ? 1 : d === 1 ? 1 : d;
      const power: number = d + measureOrder;
      let cScale: number = 0;
      let cVal: number = 0;
      if (power <= 3) {
        cScale = oScale;
        for (let step: number = 0; step < measureOrder; ++step)
          cScale *= power - step;
        cVal = power === 0 ? cArr0 : power === 1 ? cArr1 : power === 2 ? cArr2 : cArr3;
      }
      const bVal: number = d === 0 ? bArr0 : d === 1 ? bArr1 : d === 2 ? bArr2 : bArr3;
      const bScale: number = bVal !== 0 ? oScale : 0;
      buildLinearTerm(cScale, cVal, bScale, bVal, k === 0 ? level : 0);
      QH[k] = TERM_OUT[0]!;
      QL[k] = TERM_OUT[1]!;
      QE[k] = TERM_OUT[2]!;
    }
  }

  // Certify exact degree and type.
  let deg: number = 0;
  for (let k: number = 3; k >= 1; --k) {
    const s: number = certifiedCoeffSign(QH[k]!, QL[k]!, QE[k]!);
    if (s === 2) return null;
    if (s !== 0) {
      deg = k;
      break;
    }
  }
  const type: ICubicRoots["type"] =
    deg === 0 ? "constant" : deg === 1 ? "affine" : "polynomial";

  const atStart: number = certifiedCoeffSign(QH[0]!, QL[0]!, QE[0]!);
  if (atStart === 2) return null;
  let afterStart: number = atStart;
  if (atStart === 0) {
    for (let k: number = 1; k <= deg; ++k) {
      const s: number = certifiedCoeffSign(QH[k]!, QL[k]!, QE[k]!);
      if (s === 2) return null;
      if (s !== 0) {
        afterStart = s;
        break;
      }
    }
  }
  if (deg === 0)
    return { type, atStart, afterStart, atEnd: atStart, interior: [] };

  const atEnd: number = certifiedSignPoly(deg, QH, QL, QE, seconds);
  if (atEnd === 2) return null;

  // Degree 1: strictly monotone on [0, seconds].
  if (deg === 1) {
    if (atStart !== 0 && atEnd !== 0 && atStart !== atEnd) {
      const root: IGridRoot | null = isolateMonotoneRoot(0, seconds, atStart, atEnd, 1);
      if (root === null) return null;
      return { type, atStart, afterStart, atEnd, interior: [root] };
    }
    return { type, atStart, afterStart, atEnd, interior: [] };
  }

  // Build exact double-double coefficients of p'(t) = d0 + d1*t + d2*t^2.
  DPH[0] = QH[1]!; DPL[0] = QL[1]!; DPE[0] = QE[1]!;
  DPH[1] = 2 * QH[2]!; DPL[1] = 2 * QL[2]!; DPE[1] = 2 * QE[2]!;
  if (deg === 3) {
    scaleSmallDD(3, QH[3]!, QL[3]!, QE[3]!);
    DPH[2] = TERM_OUT[0]!; DPL[2] = TERM_OUT[1]!; DPE[2] = TERM_OUT[2]!;
  } else {
    DPH[2] = 0; DPL[2] = 0; DPE[2] = 0;
  }

  // Degree 2: p'(t) = d0 + d1*t is linear and strictly monotone.
  if (deg === 2) {
    const sp0: number = certifiedCoeffSign(DPH[0]!, DPL[0]!, DPE[0]!);
    if (sp0 === 2) return null;
    const spS: number = certifiedSignPoly(1, DPH, DPL, DPE, seconds);
    if (spS === 2) return null;
    if (sp0 === 0 || spS === 0 || sp0 === spS) {
      // Strictly monotone on [0, seconds].
      if (atStart !== 0 && atEnd !== 0 && atStart !== atEnd) {
        const root: IGridRoot | null = isolateMonotoneRoot(0, seconds, atStart, atEnd, 2);
        if (root === null) return null;
        return { type, atStart, afterStart, atEnd, interior: [root] };
      }
      return { type, atStart, afterStart, atEnd, interior: [] };
    }
    // Unique critical point in (0, seconds).
    const guess: number = -DPH[0]! / DPH[1]!;
    if (!isolateCriticalPoint(2, 0, seconds, sp0, spS, guess)) return null;
    const cLo: number = CRIT_OUT[0]!;
    const cHi: number = CRIT_OUT[1]!;
    const cSign: number = CRIT_OUT[2]!;
    const interior: IGridRoot[] = [];
    if (atStart !== 0 && atStart !== cSign) {
      const r: IGridRoot | null = isolateMonotoneRoot(0, cLo, atStart, cSign, 2);
      if (r === null) return null;
      interior.push(r);
    }
    if (atEnd !== 0 && cSign !== atEnd) {
      const r: IGridRoot | null = isolateMonotoneRoot(cHi, seconds, cSign, atEnd, 2);
      if (r === null) return null;
      interior.push(r);
    }
    return { type, atStart, afterStart, atEnd, interior };
  }

  // Degree 3: p''(t) = 2*q2 + 6*q3*t is linear.
  DDPH[0] = 2 * QH[2]!; DDPL[0] = 2 * QL[2]!; DDPE[0] = 2 * QE[2]!;
  scaleSmallDD(6, QH[3]!, QL[3]!, QE[3]!);
  DDPH[1] = TERM_OUT[0]!; DDPL[1] = TERM_OUT[1]!; DDPE[1] = TERM_OUT[2]!;

  const leadSign: number = certifiedCoeffSign(QH[3]!, QL[3]!, QE[3]!);
  if (leadSign === 2 || leadSign === 0) return null;
  const spp0: number = certifiedCoeffSign(DDPH[0]!, DDPL[0]!, DDPE[0]!);
  if (spp0 === 2) return null;
  const sppS: number = certifiedSignPoly(1, DDPH, DDPL, DDPE, seconds);
  if (sppS === 2) return null;
  const sp0: number = certifiedCoeffSign(DPH[0]!, DPL[0]!, DPE[0]!);
  if (sp0 === 2) return null;
  const spS: number = certifiedSignPoly(2, DPH, DPL, DPE, seconds);
  if (spS === 2) return null;

  // Case A/B: inflection point outside (0, seconds) => p'(t) is strictly monotone on [0, seconds].
  if (spp0 * leadSign >= 0 || sppS * leadSign <= 0) {
    if (sp0 === 0 || spS === 0 || sp0 === spS) {
      if (atStart !== 0 && atEnd !== 0 && atStart !== atEnd) {
        const r: IGridRoot | null = isolateMonotoneRoot(0, seconds, atStart, atEnd, 3);
        if (r === null) return null;
        return { type, atStart, afterStart, atEnd, interior: [r] };
      }
      return { type, atStart, afterStart, atEnd, interior: [] };
    }
    const qCount: 0 | 1 | 2 = writeQuadraticRoots(DPH[2]!, DPH[1]!, DPH[0]!, QUAD_OUT);
    let guess: number = seconds * 0.5;
    for (let i: number = 0; i < qCount; ++i) {
      const cand: number = QUAD_OUT[i]!;
      if (cand > 0 && cand < seconds) {
        guess = cand;
        break;
      }
    }
    if (!isolateCriticalPoint(3, 0, seconds, sp0, spS, guess)) return null;
    const cLo: number = CRIT_OUT[0]!;
    const cHi: number = CRIT_OUT[1]!;
    const cSign: number = CRIT_OUT[2]!;
    const interior: IGridRoot[] = [];
    if (atStart !== 0 && atStart !== cSign) {
      const r: IGridRoot | null = isolateMonotoneRoot(0, cLo, atStart, cSign, 3);
      if (r === null) return null;
      interior.push(r);
    }
    if (atEnd !== 0 && cSign !== atEnd) {
      const r: IGridRoot | null = isolateMonotoneRoot(cHi, seconds, cSign, atEnd, 3);
      if (r === null) return null;
      interior.push(r);
    }
    return { type, atStart, afterStart, atEnd, interior };
  }

  // Case C: inflection point strictly inside (0, seconds).
  const infGuess: number = -DDPH[0]! / DDPH[1]!;
  if (!(infGuess > 0 && infGuess < seconds)) return null;
  const spInf: number = certifiedSignPoly(2, DPH, DPL, DPE, infGuess);
  if (spInf === 2) return null;
  if (spInf !== -leadSign) {
    // Check if discriminant of p'(t) is certified strictly negative (q2^2 - 3*q3*q1 < 0).
    if (certifiedDerivDiscNeg()) {
      if (atStart !== 0 && atEnd !== 0 && atStart !== atEnd) {
        const r: IGridRoot | null = isolateMonotoneRoot(0, seconds, atStart, atEnd, 3);
        if (r === null) return null;
        return { type, atStart, afterStart, atEnd, interior: [r] };
      }
      return { type, atStart, afterStart, atEnd, interior: [] };
    }
    return null;
  }

  // Certified: p'(infGuess) has sign -leadSign, so p' has at most one root in (0, infGuess)
  // and at most one root in (infGuess, seconds).
  const hasLeft: boolean = sp0 === leadSign;
  const hasRight: boolean = spS === leadSign;
  if (!hasLeft && !hasRight) {
    // p' has constant sign -leadSign on (0, seconds): strictly monotone.
    if (atStart !== 0 && atEnd !== 0 && atStart !== atEnd) {
      const r: IGridRoot | null = isolateMonotoneRoot(0, seconds, atStart, atEnd, 3);
      if (r === null) return null;
      return { type, atStart, afterStart, atEnd, interior: [r] };
    }
    return { type, atStart, afterStart, atEnd, interior: [] };
  }

  const qCount: 0 | 1 | 2 = writeQuadraticRoots(DPH[2]!, DPH[1]!, DPH[0]!, QUAD_OUT);
  let r1Guess: number = infGuess * 0.5;
  let r2Guess: number = infGuess + (seconds - infGuess) * 0.5;
  for (let i: number = 0; i < qCount; ++i) {
    const cand: number = QUAD_OUT[i]!;
    if (cand > 0 && cand < infGuess) r1Guess = cand;
    else if (cand > infGuess && cand < seconds) r2Guess = cand;
  }

  let c1Lo: number = 0;
  let c1Hi: number = 0;
  let c1Sign: number = 0;
  if (hasLeft) {
    if (!isolateCriticalPoint(3, 0, infGuess, leadSign, -leadSign, r1Guess)) return null;
    c1Lo = CRIT_OUT[0]!;
    c1Hi = CRIT_OUT[1]!;
    c1Sign = CRIT_OUT[2]!;
  }

  let c2Lo: number = 0;
  let c2Hi: number = 0;
  let c2Sign: number = 0;
  if (hasRight) {
    if (!isolateCriticalPoint(3, infGuess, seconds, -leadSign, leadSign, r2Guess)) return null;
    c2Lo = CRIT_OUT[0]!;
    c2Hi = CRIT_OUT[1]!;
    c2Sign = CRIT_OUT[2]!;
  }

  if (hasLeft && hasRight && !(c1Hi < c2Lo)) return null;

  const interior: IGridRoot[] = [];
  if (hasLeft && hasRight) {
    if (atStart !== 0 && atStart !== c1Sign) {
      const r: IGridRoot | null = isolateMonotoneRoot(0, c1Lo, atStart, c1Sign, 3);
      if (r === null) return null;
      interior.push(r);
    }
    if (c1Sign !== c2Sign) {
      const r: IGridRoot | null = isolateMonotoneRoot(c1Hi, c2Lo, c1Sign, c2Sign, 3);
      if (r === null) return null;
      interior.push(r);
    }
    if (atEnd !== 0 && c2Sign !== atEnd) {
      const r: IGridRoot | null = isolateMonotoneRoot(c2Hi, seconds, c2Sign, atEnd, 3);
      if (r === null) return null;
      interior.push(r);
    }
  } else if (hasLeft) {
    if (atStart !== 0 && atStart !== c1Sign) {
      const r: IGridRoot | null = isolateMonotoneRoot(0, c1Lo, atStart, c1Sign, 3);
      if (r === null) return null;
      interior.push(r);
    }
    if (atEnd !== 0 && c1Sign !== atEnd) {
      const r: IGridRoot | null = isolateMonotoneRoot(c1Hi, seconds, c1Sign, atEnd, 3);
      if (r === null) return null;
      interior.push(r);
    }
  } else {
    if (atStart !== 0 && atStart !== c2Sign) {
      const r: IGridRoot | null = isolateMonotoneRoot(0, c2Lo, atStart, c2Sign, 3);
      if (r === null) return null;
      interior.push(r);
    }
    if (atEnd !== 0 && c2Sign !== atEnd) {
      const r: IGridRoot | null = isolateMonotoneRoot(c2Hi, seconds, c2Sign, atEnd, 3);
      if (r === null) return null;
      interior.push(r);
    }
  }
  return { type, atStart, afterStart, atEnd, interior };
}

/** Exact TwoSum-based scaling by a small integer in {0, 1, 2, 3, 6} into TERM_OUT[0..1]. */
function scaleSmallScalar(scale: number, value: number): void {
  if (scale === 0 || value === 0) {
    TERM_OUT[0] = 0; TERM_OUT[1] = 0;
    return;
  }
  if (scale === 1 || scale === 2) {
    TERM_OUT[0] = scale * value; TERM_OUT[1] = 0;
    return;
  }
  // 3*x = 2*x + x and 6*x = 4*x + 2*x; both summands are exact power-of-two multiples,
  // so Knuth TwoSum is exact for every finite binary64 value without underflow loss.
  const a: number = (scale === 3 ? 2 : 4) * value;
  const b: number = (scale === 3 ? 1 : 2) * value;
  const s: number = a + b;
  const bv: number = s - a;
  TERM_OUT[0] = s;
  TERM_OUT[1] = (a - (s - bv)) + (b - bv);
}

/** Add two double-doubles `(ah, al) + (bh, bl)` into TERM_OUT = `[h, l, err]`. */
function addDDToTerm(
  ah: number,
  al: number,
  bh: number,
  bl: number,
  priorErr: number,
): void {
  if (bh === 0 && bl === 0) {
    TERM_OUT[0] = ah; TERM_OUT[1] = al; TERM_OUT[2] = priorErr;
    return;
  }
  if (ah === 0 && al === 0) {
    TERM_OUT[0] = bh; TERM_OUT[1] = bl; TERM_OUT[2] = priorErr;
    return;
  }
  if (al === 0 && bl === 0) {
    const s: number = ah + bh;
    const bv: number = s - ah;
    TERM_OUT[0] = s;
    TERM_OUT[1] = (ah - (s - bv)) + (bh - bv);
    TERM_OUT[2] = priorErr;
    return;
  }
  const s1: number = ah + bh;
  let bv: number = s1 - ah;
  const s2: number = (ah - (s1 - bv)) + (bh - bv);
  const t1: number = al + bl;
  bv = t1 - al;
  const t2: number = (al - (t1 - bv)) + (bl - bv);
  const c1: number = s2 + t1;
  bv = c1 - s2;
  const c2: number = (s2 - (c1 - bv)) + (t1 - bv);
  const h1: number = s1 + c1;
  bv = h1 - s1;
  const e1: number = (s1 - (h1 - bv)) + (c1 - bv);
  const l1: number = e1 + c2;
  bv = l1 - e1;
  const e2: number = (e1 - (l1 - bv)) + (c2 - bv);
  const l2: number = l1 + t2;
  bv = l2 - l1;
  const e3: number = (l1 - (l2 - bv)) + (t2 - bv);
  const hf: number = h1 + l2;
  bv = hf - h1;
  const lf: number = (h1 - (hf - bv)) + (l2 - bv);
  const rem: number = Math.abs(e2) + Math.abs(e3);
  TERM_OUT[0] = hf;
  TERM_OUT[1] = lf;
  TERM_OUT[2] = rem === 0 ? priorErr : priorErr + rem * 1.0001 + DD_FLOOR;
}

/** Compute `cScale * cVal - bScale * bVal - levelVal` into TERM_OUT = `[h, l, err]`. */
function buildLinearTerm(
  cScale: number,
  cVal: number,
  bScale: number,
  bVal: number,
  levelVal: number,
): void {
  scaleSmallScalar(cScale, cVal);
  let ah: number = TERM_OUT[0]!;
  let al: number = TERM_OUT[1]!;
  let err: number = 0;
  if (bScale !== 0 && bVal !== 0) {
    scaleSmallScalar(bScale, -bVal);
    addDDToTerm(ah, al, TERM_OUT[0]!, TERM_OUT[1]!, err);
    ah = TERM_OUT[0]!; al = TERM_OUT[1]!; err = TERM_OUT[2]!;
  }
  if (levelVal !== 0) {
    addDDToTerm(ah, al, -levelVal, 0, err);
    return;
  }
  TERM_OUT[0] = ah; TERM_OUT[1] = al; TERM_OUT[2] = err;
}

/** Multiply a double-double `(qh, ql, qe)` by small integer 3 or 6 into TERM_OUT. */
function scaleSmallDD(scale: 3 | 6, qh: number, ql: number, qe: number): void {
  scaleSmallScalar(scale, qh);
  const ah: number = TERM_OUT[0]!;
  const al: number = TERM_OUT[1]!;
  scaleSmallScalar(scale, ql);
  addDDToTerm(ah, al, TERM_OUT[0]!, TERM_OUT[1]!, scale * qe);
}

/** Return exact sign in `{-1, 0, 1}`, or `2` when uncertain. */
function certifiedCoeffSign(h: number, l: number, e: number): number {
  if (e === 0) {
    if (h !== 0) return h > 0 ? 1 : -1;
    if (l !== 0) return l > 0 ? 1 : -1;
    return 0;
  }
  if (Math.abs(h) > e + Math.abs(l)) return h > 0 ? 1 : -1;
  return 2;
}

/**
 * Evaluate a double-double polynomial at `t >= 0` by compensated Horner, writing
 * `[hi, lo, errBound]` into `EVAL_OUT` with `|p_exact(t) - (hi + lo)| < errBound`.
 */
function evalDD(
  deg: number,
  qh: Float64Array,
  ql: Float64Array,
  qe: Float64Array,
  t: number,
): void {
  let sh: number = qh[deg]!;
  let sl: number = ql[deg]!;
  let err: number = qe[deg]!;
  for (let k: number = deg - 1; k >= 0; --k) {
    const ph: number = sh * t;
    let sc: number = SPLIT * sh;
    const ahi: number = sc - (sc - sh);
    const alo: number = sh - ahi;
    sc = SPLIT * t;
    const bhi: number = sc - (sc - t);
    const blo: number = t - bhi;
    const pl: number = alo * blo - (ph - ahi * bhi - alo * bhi - ahi * blo);
    const ml: number = sl * t;
    const c1: number = pl + ml;
    const rh: number = ph + c1;
    let bv: number = rh - ph;
    const rl: number = (ph - (rh - bv)) + (c1 - bv);
    const qhk: number = qh[k]!;
    const ah: number = rh + qhk;
    bv = ah - rh;
    const ae: number = (rh - (ah - bv)) + (qhk - bv);
    const b1: number = rl + ql[k]!;
    const b2: number = ae + b1;
    sh = ah + b2;
    bv = sh - ah;
    sl = (ah - (sh - bv)) + (b2 - bv);
    err = err * t + (Math.abs(ml) + Math.abs(c1) + Math.abs(b1) + Math.abs(b2)) * DD_EPS + qe[k]!;
  }
  EVAL_OUT[0] = sh;
  EVAL_OUT[1] = sl;
  EVAL_OUT[2] = err * 2 + DD_FLOOR;
}

/**
 * Certified exact sign of a double-double polynomial at `t >= 0` in `{-1, 0, 1}`,
 * or `2` when uncertain. Uses compensated Horner first and falls back to exact
 * Shewchuk expansion when the value is near or equal to zero within the safe
 * no-underflow exponent window.
 */
function certifiedSignPoly(
  deg: number,
  qh: Float64Array,
  ql: Float64Array,
  qe: Float64Array,
  t: number,
): number {
  if (t === 0) return certifiedCoeffSign(qh[0]!, ql[0]!, qe[0]!);
  evalDD(deg, qh, ql, qe, t);
  const sh: number = EVAL_OUT[0]!;
  const sl: number = EVAL_OUT[1]!;
  const err: number = EVAL_OUT[2]!;
  if (Math.abs(sh) > err + Math.abs(sl)) return sh > 0 ? 1 : -1;
  return exactShewchukSign(deg, qh, ql, qe, t);
}

/** Exact Shewchuk expansion sign check for exact/near roots within the no-underflow window. */
function exactShewchukSign(
  deg: number,
  qh: Float64Array,
  ql: Float64Array,
  qe: Float64Array,
  t: number,
): number {
  if (!(t >= EXACT_MIN && t <= EXACT_MAX)) return 2;
  for (let k: number = 0; k <= deg; ++k) {
    const qek: number = qe[k]!;
    if (qek !== 0) return 2;
    const h: number = Math.abs(qh[k]!);
    const l: number = Math.abs(ql[k]!);
    if (h !== 0 && !(h >= EXACT_MIN && h <= EXACT_MAX)) return 2;
    if (l !== 0 && !(l >= EXACT_MIN && l <= EXACT_MAX)) return 2;
  }
  let cur: Float64Array = EXP_A;
  let alt: Float64Array = EXP_B;
  let len: number = 0;
  const qld: number = ql[deg]!;
  const qhd: number = qh[deg]!;
  if (qld !== 0) cur[len++] = qld;
  if (qhd !== 0) cur[len++] = qhd;
  if (len === 0) {
    cur[0] = 0;
    len = 1;
  }
  for (let k: number = deg - 1; k >= 0; --k) {
    if (!(len === 1 && cur[0] === 0)) {
      len = shewchukScale(len, cur, t, alt);
      const swap: Float64Array = cur;
      cur = alt;
      alt = swap;
    }
    let tLen: number = 0;
    const qlk: number = ql[k]!;
    const qhk: number = qh[k]!;
    if (qlk !== 0) EXP_T[tLen++] = qlk;
    if (qhk !== 0) EXP_T[tLen++] = qhk;
    if (tLen > 0) {
      if (len === 1 && cur[0] === 0) {
        cur[0] = EXP_T[0]!;
        if (tLen === 2) cur[1] = EXP_T[1]!;
        len = tLen;
      } else {
        len = shewchukSum(len, cur, tLen, EXP_T, alt);
        const swap: Float64Array = cur;
        cur = alt;
        alt = swap;
      }
    }
  }
  const top: number = cur[len - 1]!;
  return top > 0 ? 1 : top < 0 ? -1 : 0;
}

/** Certify strictly negative derivative discriminant `q2^2 - 3*q3*q1 < 0` in double-double. */
function certifiedDerivDiscNeg(): boolean {
  // Compute q2^2 in double-double with error bound.
  const q2h: number = QH[2]!;
  const q2l: number = QL[2]!;
  const q2e: number = QE[2]!;
  const a1: number = q2h * q2h;
  let sc: number = SPLIT * q2h;
  const ah2: number = sc - (sc - q2h);
  const al2: number = q2h - ah2;
  const a2: number = al2 * al2 - (a1 - ah2 * ah2 - 2 * ah2 * al2) + 2 * q2h * q2l;
  const sqErr: number = (Math.abs(2 * q2h * q2l) + Math.abs(q2l * q2l)) * DD_EPS +
    q2e * (2 * Math.abs(q2h) + q2e);
  // Compute 3*q3 * q1 = d2 * q1 in double-double with error bound.
  const d2h: number = DPH[2]!;
  const d2l: number = DPL[2]!;
  const d2e: number = DPE[2]!;
  const q1h: number = QH[1]!;
  const q1l: number = QL[1]!;
  const q1e: number = QE[1]!;
  const b1: number = d2h * q1h;
  sc = SPLIT * d2h;
  const bh: number = sc - (sc - d2h);
  const bl: number = d2h - bh;
  sc = SPLIT * q1h;
  const ch: number = sc - (sc - q1h);
  const cl: number = q1h - ch;
  const b2: number = bl * cl - (b1 - bh * ch - bl * ch - bh * cl) + d2h * q1l + d2l * q1h;
  const prErr: number = (Math.abs(d2h * q1l) + Math.abs(d2l * q1h) + Math.abs(d2l * q1l)) * DD_EPS +
    d2e * Math.abs(q1h) + q1e * Math.abs(d2h) + d2e * q1e;
  const diff: number = (a1 - b1) + (a2 - b2);
  const bound: number = (sqErr + prErr + (Math.abs(a1) + Math.abs(b1)) * DD_EPS * DD_EPS * 16 +
    (Math.abs(a2) + Math.abs(b2)) * DD_EPS * 4) * 2 + DD_FLOOR;
  return diff < -bound;
}

/**
 * Enclose a single critical point of `p` inside `(lo, hi)` where `p'(lo)` has sign
 * `sLo` and `p'(hi)` has opposite sign `sHi`, and certify via the Mean Value Theorem
 * that `p` keeps strict constant nonzero sign throughout the critical bracket.
 * Writes `[cLo, cHi, pSign]` into `CRIT_OUT`.
 */
function isolateCriticalPoint(
  deg: 2 | 3,
  lo: number,
  hi: number,
  sLo: number,
  sHi: number,
  guess: number,
): boolean {
  const dpDeg: number = deg - 1;
  let x: number = guess > lo && guess < hi ? guess : lo + (hi - lo) * 0.5;
  if (!(x > lo && x < hi)) return false;

  let cLo: number = lo;
  let cHi: number = hi;
  let bracketed: boolean = false;
  let sx: number = certifiedSignPoly(dpDeg, DPH, DPL, DPE, x);
  if (sx === 2) return false;
  if (sx !== 0) {
    if (sx === sLo) cLo = x;
    else cHi = x;
    // One free DD-residual Newton polish on p'(x) lands within 1 ULP of the critical point.
    const ddv: number = deg === 3 ? DDPH[1]! * x + DDPH[0]! : DPH[1]!;
    if (ddv !== 0) {
      const polished: number = x - (EVAL_OUT[0]! + EVAL_OUT[1]!) / ddv;
      if (polished > cLo && polished < cHi && polished !== x) {
        x = polished;
        sx = certifiedSignPoly(dpDeg, DPH, DPL, DPE, x);
        if (sx === 2) return false;
      }
    }
  }
  if (sx === 0) {
    cLo = adjacentFloat64(x, false);
    cHi = adjacentFloat64(x, true);
    if (!(cLo > lo && cHi < hi)) return false;
    if (certifiedSignPoly(dpDeg, DPH, DPL, DPE, cLo) !== sLo) return false;
    if (certifiedSignPoly(dpDeg, DPH, DPL, DPE, cHi) !== sHi) return false;
    bracketed = true;
  } else if (sx === sLo) {
    cLo = x;
    let probe: number = x;
    for (let step: number = 0; step < 4; ++step) {
      probe = adjacentFloat64(probe, true);
      if (!(probe < cHi)) break;
      const sp: number = certifiedSignPoly(dpDeg, DPH, DPL, DPE, probe);
      if (sp === 2) return false;
      if (sp === sLo) {
        cLo = probe;
      } else if (sp === sHi) {
        cHi = probe;
        bracketed = true;
        break;
      } else {
        const past: number = adjacentFloat64(probe, true);
        if (!(past < hi)) return false;
        if (certifiedSignPoly(dpDeg, DPH, DPL, DPE, past) !== sHi) return false;
        cHi = past;
        bracketed = true;
        break;
      }
    }
  } else {
    cHi = x;
    let probe: number = x;
    for (let step: number = 0; step < 4; ++step) {
      probe = adjacentFloat64(probe, false);
      if (!(probe > cLo)) break;
      const sp: number = certifiedSignPoly(dpDeg, DPH, DPL, DPE, probe);
      if (sp === 2) return false;
      if (sp === sHi) {
        cHi = probe;
      } else if (sp === sLo) {
        cLo = probe;
        bracketed = true;
        break;
      } else {
        const before: number = adjacentFloat64(probe, false);
        if (!(before > lo)) return false;
        if (certifiedSignPoly(dpDeg, DPH, DPL, DPE, before) !== sLo) return false;
        cLo = before;
        bracketed = true;
        break;
      }
    }
  }

  if (!bracketed) {
    for (let iter: number = 0; iter < 64; ++iter) {
      WORD_VIEW.setFloat64(0, cLo === 0 ? 0 : cLo, false);
      const hiA: number = WORD_VIEW.getUint32(0, false);
      const loA: number = WORD_VIEW.getUint32(4, false);
      WORD_VIEW.setFloat64(0, cHi, false);
      const hiB: number = WORD_VIEW.getUint32(0, false);
      const loB: number = WORD_VIEW.getUint32(4, false);
      const diffLo: number = (loB - loA) >>> 0;
      const borrow: number = loB < loA ? 1 : 0;
      const diffHi: number = (hiB - hiA - borrow) >>> 0;
      if (diffHi === 0 && diffLo <= 1) {
        if (diffLo === 0) return false;
        bracketed = true;
        break;
      }
      const halfLo: number = (diffLo >>> 1) | ((diffHi & 1) << 31);
      const halfHi: number = diffHi >>> 1;
      const midLo: number = (loA + halfLo) >>> 0;
      const carry: number = midLo < loA ? 1 : 0;
      const midHi: number = (hiA + halfHi + carry) >>> 0;
      WORD_VIEW.setUint32(0, midHi, false);
      WORD_VIEW.setUint32(4, midLo, false);
      const mid: number = WORD_VIEW.getFloat64(0, false);
      const sm: number = certifiedSignPoly(dpDeg, DPH, DPL, DPE, mid);
      if (sm === 2) return false;
      if (sm === 0) {
        cLo = adjacentFloat64(mid, false);
        cHi = adjacentFloat64(mid, true);
        if (!(cLo > lo && cHi < hi)) return false;
        if (certifiedSignPoly(dpDeg, DPH, DPL, DPE, cLo) !== sLo) return false;
        if (certifiedSignPoly(dpDeg, DPH, DPL, DPE, cHi) !== sHi) return false;
        bracketed = true;
        break;
      }
      if (sm === sLo) cLo = mid;
      else cHi = mid;
    }
    if (!bracketed) return false;
  }

  if (!(cLo > lo && cLo < cHi && cHi < hi)) return false;
  // For degree 3, verify p'' keeps constant nonzero sign across [cLo, cHi] so |p'| is bounded by its endpoints.
  if (deg === 3) {
    const s2Lo: number = certifiedSignPoly(1, DDPH, DDPL, DDPE, cLo);
    if (s2Lo === 2 || s2Lo === 0) return false;
    const s2Hi: number = certifiedSignPoly(1, DDPH, DDPL, DDPE, cHi);
    if (s2Hi !== s2Lo) return false;
  }

  // Certify p keeps constant strict nonzero sign throughout [cLo, cHi] via MVT.
  evalDD(dpDeg, DPH, DPL, DPE, cLo);
  const mLo: number = Math.abs(EVAL_OUT[0]!) + Math.abs(EVAL_OUT[1]!) + EVAL_OUT[2]!;
  evalDD(dpDeg, DPH, DPL, DPE, cHi);
  const mHi: number = Math.abs(EVAL_OUT[0]!) + Math.abs(EVAL_OUT[1]!) + EVAL_OUT[2]!;
  const maxSlope: number = mLo > mHi ? mLo : mHi;
  const varBound: number = 1.01 * maxSlope * (cHi - cLo) + DD_FLOOR;
  evalDD(deg, QH, QL, QE, cLo);
  const pH: number = EVAL_OUT[0]!;
  const pL: number = EVAL_OUT[1]!;
  const pE: number = EVAL_OUT[2]!;
  if (!(Math.abs(pH) > Math.abs(pL) + pE + varBound)) return false;

  CRIT_OUT[0] = cLo;
  CRIT_OUT[1] = cHi;
  CRIT_OUT[2] = pH > 0 ? 1 : -1;
  return true;
}

/**
 * Isolate the unique simple root of `p` in a strictly monotone interval `[a, b]`
 * with certified opposite endpoint signs `sA`, `sB` to either an exact binary64
 * root or two adjacent binary64 values.
 */
function isolateMonotoneRoot(
  a: number,
  b: number,
  sA: number,
  sB: number,
  deg: 1 | 2 | 3,
): IGridRoot | null {
  // Fast untrusted binary64 safeguarded Newton to land within ~1-2 ULPs of the root.
  let lo: number = a;
  let hi: number = b;
  let x: number = deg === 1 ? -QH[0]! / QH[1]! : lo + (hi - lo) * 0.5;
  if (!(x > lo && x < hi)) x = lo + (hi - lo) * 0.5;
  if (deg > 1) {
    let prevStep: number = hi - lo;
    let lastStep: number = hi - lo;
    for (let iter: number = 0; iter < 24; ++iter) {
      if (!(x > lo && x < hi)) break;
      let v: number = QH[deg]!;
      let dv: number = deg * QH[deg]!;
      for (let k: number = deg - 1; k >= 1; --k) {
        v = v * x + QH[k]!;
        dv = dv * x + k * QH[k]!;
      }
      v = v * x + QH[0]!;
      if (v === 0) break;
      if ((v > 0 ? 1 : -1) === sA) lo = x;
      else hi = x;
      let next: number;
      if (dv !== 0) {
        const delta: number = v / dv;
        const cand: number = x - delta;
        const absDelta: number = Math.abs(delta);
        if (cand > lo && cand < hi && absDelta <= prevStep * 0.5) {
          next = cand;
          if (absDelta <= 4 * DD_EPS * (x > 1 ? x : 1)) {
            x = next;
            break;
          }
        } else {
          next = lo + (hi - lo) * 0.5;
        }
      } else {
        next = lo + (hi - lo) * 0.5;
      }
      if (next === x) break;
      prevStep = lastStep;
      lastStep = Math.abs(next - x);
      x = next;
    }
  }

  // Certified snapping around x, using one free DD-residual Newton step to land within 1 ULP.
  let cLo: number = a;
  let cHi: number = b;
  if (x > cLo && x < cHi) {
    let sx: number = certifiedSignPoly(deg, QH, QL, QE, x);
    if (sx === 2) return null;
    if (sx === 0) return { start: x, end: x, count: 1, after: sB };
    if (sx === sA) cLo = x;
    else cHi = x;
    // EVAL_OUT already holds the 106-bit residual p(x); one Newton polish lands within 1 ULP.
    if (deg > 1) {
      let dv: number = deg * QH[deg]!;
      for (let k: number = deg - 1; k >= 1; --k) dv = dv * x + k * QH[k]!;
      if (dv !== 0) {
        const polished: number = x - (EVAL_OUT[0]! + EVAL_OUT[1]!) / dv;
        if (polished > cLo && polished < cHi && polished !== x) {
          x = polished;
          sx = certifiedSignPoly(deg, QH, QL, QE, x);
          if (sx === 2) return null;
          if (sx === 0) return { start: x, end: x, count: 1, after: sB };
          if (sx === sA) cLo = x;
          else cHi = x;
        }
      }
    }
    if (sx === sA) {
      let probe: number = x;
      for (let step: number = 0; step < 4; ++step) {
        probe = adjacentFloat64(probe, true);
        if (probe >= cHi) {
          if (probe === cHi) return { start: cLo, end: cHi, count: 1, after: sB };
          break;
        }
        const sp: number = certifiedSignPoly(deg, QH, QL, QE, probe);
        if (sp === 2) return null;
        if (sp === 0) return { start: probe, end: probe, count: 1, after: sB };
        if (sp === sB) return { start: cLo, end: probe, count: 1, after: sB };
        cLo = probe;
      }
    } else {
      let probe: number = x;
      for (let step: number = 0; step < 4; ++step) {
        probe = adjacentFloat64(probe, false);
        if (probe <= cLo) {
          if (probe === cLo) return { start: cLo, end: cHi, count: 1, after: sB };
          break;
        }
        const sp: number = certifiedSignPoly(deg, QH, QL, QE, probe);
        if (sp === 2) return null;
        if (sp === 0) return { start: probe, end: probe, count: 1, after: sB };
        if (sp === sA) return { start: probe, end: cHi, count: 1, after: sB };
        cHi = probe;
      }
    }
  }

  // Exact binary64 index bisection on nonnegative [cLo, cHi] until adjacent.
  for (let iter: number = 0; iter < 64; ++iter) {
    WORD_VIEW.setFloat64(0, cLo === 0 ? 0 : cLo, false);
    const hiA: number = WORD_VIEW.getUint32(0, false);
    const loA: number = WORD_VIEW.getUint32(4, false);
    WORD_VIEW.setFloat64(0, cHi, false);
    const hiB: number = WORD_VIEW.getUint32(0, false);
    const loB: number = WORD_VIEW.getUint32(4, false);
    const diffLo: number = (loB - loA) >>> 0;
    const borrow: number = loB < loA ? 1 : 0;
    const diffHi: number = (hiB - hiA - borrow) >>> 0;
    if (diffHi === 0 && diffLo <= 1) {
      if (diffLo === 0) return null;
      return { start: cLo, end: cHi, count: 1, after: sB };
    }
    const halfLo: number = (diffLo >>> 1) | ((diffHi & 1) << 31);
    const halfHi: number = diffHi >>> 1;
    const midLo: number = (loA + halfLo) >>> 0;
    const carry: number = midLo < loA ? 1 : 0;
    const midHi: number = (hiA + halfHi + carry) >>> 0;
    WORD_VIEW.setUint32(0, midHi, false);
    WORD_VIEW.setUint32(4, midLo, false);
    const mid: number = WORD_VIEW.getFloat64(0, false);
    const sm: number = certifiedSignPoly(deg, QH, QL, QE, mid);
    if (sm === 2) return null;
    if (sm === 0) return { start: mid, end: mid, count: 1, after: sB };
    if (sm === sA) cLo = mid;
    else cHi = mid;
  }
  return null;
}

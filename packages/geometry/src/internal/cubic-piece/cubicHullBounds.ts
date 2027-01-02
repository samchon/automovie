import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { ICubicHullBounds } from "./ICubicHullBounds";

/**
 * Compute certified outward-rounded Bernstein convex-hull `[min, max, maxAbsRate]`
 * bounds for a power-basis cubic `c0 + c1*u + c2*u^2 + c3*u^3` over `[0, seconds]`
 * without root finding or square roots, reading each of the four coefficients once.
 *
 * Directed binary64 outward rounding ensures strict enclosure of both the exact
 * real polynomial and Horner-evaluated `cubicValue` / `cubicRate` with zero
 * arbitrary epsilon slack (exact on constant polynomials).
 */
export function cubicHullBounds(
  coefficients: ArrayLike<number>,
  offset: number,
  seconds: number,
): ICubicHullBounds {
  const c0: number = coefficients[offset]!;
  const c1: number = coefficients[offset + 1]!;
  const c2: number = coefficients[offset + 2]!;
  const c3: number = coefficients[offset + 3]!;

  // Directed-rounding interval bounds for powers of `seconds` and scaled terms.
  // Multiply iteratively by `seconds` (c_k -> c_k*t -> c_k*t^2 -> c_k*t^3) so
  // intermediate duration powers cannot overflow or underflow when the scaled term
  // itself is finite. Lower bounds stay <= MAX_VALUE and upper bounds stay >= -MAX_VALUE
  // so opposite-sign overflows widen to [-Infinity, Infinity] instead of NaN.
  let d1Lo: number;
  let d1Hi: number;
  if (c1 === 0 || seconds === 0) {
    d1Lo = 0;
    d1Hi = 0;
  } else if (c1 === 1) {
    d1Lo = seconds;
    d1Hi = seconds;
  } else if (seconds === 1) {
    d1Lo = c1;
    d1Hi = c1;
  } else {
    const p: number = c1 * seconds;
    d1Lo = stepLo(p);
    d1Hi = stepHi(p);
  }

  let c2tLo: number;
  let c2tHi: number;
  if (c2 === 0 || seconds === 0) {
    c2tLo = 0;
    c2tHi = 0;
  } else if (c2 === 1) {
    c2tLo = seconds;
    c2tHi = seconds;
  } else if (seconds === 1) {
    c2tLo = c2;
    c2tHi = c2;
  } else {
    const p: number = c2 * seconds;
    c2tLo = stepLo(p);
    c2tHi = stepHi(p);
  }

  let d2Lo: number;
  let d2Hi: number;
  if (c2tLo === 0 && c2tHi === 0) {
    d2Lo = 0;
    d2Hi = 0;
  } else if (seconds === 1) {
    d2Lo = c2tLo;
    d2Hi = c2tHi;
  } else {
    d2Lo = scaleLo(c2tLo, seconds);
    d2Hi = scaleHi(c2tHi, seconds);
  }

  let c3tLo: number;
  let c3tHi: number;
  if (c3 === 0 || seconds === 0) {
    c3tLo = 0;
    c3tHi = 0;
  } else if (c3 === 1) {
    c3tLo = seconds;
    c3tHi = seconds;
  } else if (seconds === 1) {
    c3tLo = c3;
    c3tHi = c3;
  } else {
    const p: number = c3 * seconds;
    c3tLo = stepLo(p);
    c3tHi = stepHi(p);
  }

  let c3t2Lo: number;
  let c3t2Hi: number;
  if (c3tLo === 0 && c3tHi === 0) {
    c3t2Lo = 0;
    c3t2Hi = 0;
  } else if (seconds === 1) {
    c3t2Lo = c3tLo;
    c3t2Hi = c3tHi;
  } else {
    c3t2Lo = scaleLo(c3tLo, seconds);
    c3t2Hi = scaleHi(c3tHi, seconds);
  }

  let d3Lo: number;
  let d3Hi: number;
  if (c3t2Lo === 0 && c3t2Hi === 0) {
    d3Lo = 0;
    d3Hi = 0;
  } else if (seconds === 1) {
    d3Lo = c3t2Lo;
    d3Hi = c3t2Hi;
  } else {
    d3Lo = scaleLo(c3t2Lo, seconds);
    d3Hi = scaleHi(c3t2Hi, seconds);
  }

  // Bernstein control points of p(u) on [0, seconds]:
  // b0 = c0, b1 = c0 + d1/3, b2 = c0 + (2*d1 + d2)/3, b3 = c0 + (d1 + (d2 + d3)).
  const b0Lo: number = c0;
  const b0Hi: number = c0;

  const b1Lo: number = addLo(c0, div3Lo(d1Lo));
  const b1Hi: number = addHi(c0, div3Hi(d1Hi));

  const b2Lo: number = addLo(c0, div3Lo(addLo(mul2Lo(d1Lo), d2Lo)));
  const b2Hi: number = addHi(c0, div3Hi(addHi(mul2Hi(d1Hi), d2Hi)));

  const b3Lo: number = addLo(c0, addLo(d1Lo, addLo(d2Lo, d3Lo)));
  const b3Hi: number = addHi(c0, addHi(d1Hi, addHi(d2Hi, d3Hi)));

  // Bernstein control points of p'(u) on [0, seconds]:
  // v0 = c1, v1 = c1 + c2*t, v2 = c1 + 2*c2*t + 3*c3*t^2.
  // Also cover overflow in Horner `cubicRate` (`3 * c3` or `2 * c2`) for positive duration.
  const hornerRateOverflow: boolean =
    seconds > 0 && (Math.abs(3 * c3) === Infinity || Math.abs(2 * c2) === Infinity);

  let maxAbsRate: number;
  if (hornerRateOverflow) {
    maxAbsRate = Infinity;
  } else {
    const threeC3t2Lo: number = scaleLo(c3t2Lo, 3);
    const threeC3t2Hi: number = scaleHi(c3t2Hi, 3);

    const av0: number = c1 < 0 ? -c1 : c1;
    const v1Lo: number = addLo(c1, c2tLo);
    const v1Hi: number = addHi(c1, c2tHi);
    const av1: number = Math.max(
      v1Lo < 0 ? -v1Lo : v1Lo,
      v1Hi < 0 ? -v1Hi : v1Hi,
    );
    const v2Lo: number = addLo(c1, addLo(mul2Lo(c2tLo), threeC3t2Lo));
    const v2Hi: number = addHi(c1, addHi(mul2Hi(c2tHi), threeC3t2Hi));
    const av2: number = Math.max(
      v2Lo < 0 ? -v2Lo : v2Lo,
      v2Hi < 0 ? -v2Hi : v2Hi,
    );
    maxAbsRate = av0 > av1 ? (av0 > av2 ? av0 : av2) : av1 > av2 ? av1 : av2;
  }

  return {
    min: Math.min(b0Lo, b1Lo, b2Lo, b3Lo),
    max: Math.max(b0Hi, b1Hi, b2Hi, b3Hi),
    maxAbsRate,
  };
}

function stepLo(value: number): number {
  if (value === -Infinity) return -Infinity;
  if (value === Infinity) return Number.MAX_VALUE;
  if (value === -Number.MAX_VALUE) return -Infinity;
  return adjacentFloat64(value, false);
}

function stepHi(value: number): number {
  if (value === Infinity) return Infinity;
  if (value === -Infinity) return -Number.MAX_VALUE;
  if (value === Number.MAX_VALUE) return Infinity;
  return adjacentFloat64(value, true);
}

function scaleLo(lo: number, positive: number): number {
  if (lo === 0) return 0;
  if (lo === -Infinity) return -Infinity;
  return stepLo(lo * positive);
}

function scaleHi(hi: number, positive: number): number {
  if (hi === 0) return 0;
  if (hi === Infinity) return Infinity;
  return stepHi(hi * positive);
}

function mul2Lo(x: number): number {
  const p: number = 2 * x;
  return p === Infinity ? Number.MAX_VALUE : p;
}

function mul2Hi(x: number): number {
  const p: number = 2 * x;
  return p === -Infinity ? -Number.MAX_VALUE : p;
}

function addLo(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  if (a === -Infinity || b === -Infinity) return -Infinity;
  return stepLo(a + b);
}

function addHi(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  if (a === Infinity || b === Infinity) return Infinity;
  return stepHi(a + b);
}

function div3Lo(x: number): number {
  if (x === 0) return 0;
  if (x === -Infinity) return -Infinity;
  return stepLo(x / 3);
}

function div3Hi(x: number): number {
  if (x === 0) return 0;
  if (x === Infinity) return Infinity;
  return stepHi(x / 3);
}

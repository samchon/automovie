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
    d1Lo = stepOut(p, false);
    d1Hi = stepOut(p, true);
  }

  let t2Lo: number;
  let t2Hi: number;
  if (seconds === 0) {
    t2Lo = 0;
    t2Hi = 0;
  } else if (seconds === 1) {
    t2Lo = 1;
    t2Hi = 1;
  } else {
    const p: number = seconds * seconds;
    t2Lo = stepOut(p, false);
    t2Hi = stepOut(p, true);
  }

  let d2Lo: number;
  let d2Hi: number;
  if (c2 === 0 || (t2Lo === 0 && t2Hi === 0)) {
    d2Lo = 0;
    d2Hi = 0;
  } else if (c2 === 1) {
    d2Lo = t2Lo;
    d2Hi = t2Hi;
  } else {
    const a: number = c2 * t2Lo;
    const b: number = c2 * t2Hi;
    if (a <= b) {
      d2Lo = stepOut(a, false);
      d2Hi = stepOut(b, true);
    } else {
      d2Lo = stepOut(b, false);
      d2Hi = stepOut(a, true);
    }
  }

  let t3Lo: number;
  let t3Hi: number;
  if (seconds === 0 || (t2Lo === 0 && t2Hi === 0)) {
    t3Lo = 0;
    t3Hi = 0;
  } else if (seconds === 1) {
    t3Lo = t2Lo;
    t3Hi = t2Hi;
  } else {
    const a: number = seconds * t2Lo;
    const b: number = seconds * t2Hi;
    if (a <= b) {
      t3Lo = stepOut(a, false);
      t3Hi = stepOut(b, true);
    } else {
      t3Lo = stepOut(b, false);
      t3Hi = stepOut(a, true);
    }
  }

  let d3Lo: number;
  let d3Hi: number;
  if (c3 === 0 || (t3Lo === 0 && t3Hi === 0)) {
    d3Lo = 0;
    d3Hi = 0;
  } else if (c3 === 1) {
    d3Lo = t3Lo;
    d3Hi = t3Hi;
  } else {
    const a: number = c3 * t3Lo;
    const b: number = c3 * t3Hi;
    if (a <= b) {
      d3Lo = stepOut(a, false);
      d3Hi = stepOut(b, true);
    } else {
      d3Lo = stepOut(b, false);
      d3Hi = stepOut(a, true);
    }
  }

  // Bernstein control points of p(u) on [0, seconds]:
  // b0 = c0, b1 = c0 + d1/3, b2 = c0 + (2*d1 + d2)/3, b3 = c0 + (d1 + (d2 + d3)).
  const b0Lo: number = c0;
  const b0Hi: number = c0;

  const b1Lo: number = addLo(c0, div3Lo(d1Lo));
  const b1Hi: number = addHi(c0, div3Hi(d1Hi));

  const b2Lo: number = addLo(c0, div3Lo(addLo(2 * d1Lo, d2Lo)));
  const b2Hi: number = addHi(c0, div3Hi(addHi(2 * d1Hi, d2Hi)));

  const b3Lo: number = addLo(c0, addLo(d1Lo, addLo(d2Lo, d3Lo)));
  const b3Hi: number = addHi(c0, addHi(d1Hi, addHi(d2Hi, d3Hi)));

  // Bernstein control points of p'(u) on [0, seconds]:
  // v0 = c1, v1 = c1 + c2*t, v2 = c1 + 2*c2*t + 3*c3*t^2.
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
    c2tLo = stepOut(p, false);
    c2tHi = stepOut(p, true);
  }

  let c3t2Lo: number;
  let c3t2Hi: number;
  if (c3 === 0 || (t2Lo === 0 && t2Hi === 0)) {
    c3t2Lo = 0;
    c3t2Hi = 0;
  } else if (c3 === 1) {
    c3t2Lo = t2Lo;
    c3t2Hi = t2Hi;
  } else {
    const a: number = c3 * t2Lo;
    const b: number = c3 * t2Hi;
    if (a <= b) {
      c3t2Lo = stepOut(a, false);
      c3t2Hi = stepOut(b, true);
    } else {
      c3t2Lo = stepOut(b, false);
      c3t2Hi = stepOut(a, true);
    }
  }

  let threeC3t2Lo: number;
  let threeC3t2Hi: number;
  if (c3t2Lo === 0 && c3t2Hi === 0) {
    threeC3t2Lo = 0;
    threeC3t2Hi = 0;
  } else {
    const a: number = 3 * c3t2Lo;
    const b: number = 3 * c3t2Hi;
    if (a <= b) {
      threeC3t2Lo = stepOut(a, false);
      threeC3t2Hi = stepOut(b, true);
    } else {
      threeC3t2Lo = stepOut(b, false);
      threeC3t2Hi = stepOut(a, true);
    }
  }

  const av0: number = c1 < 0 ? -c1 : c1;
  const v1Lo: number = addLo(c1, c2tLo);
  const v1Hi: number = addHi(c1, c2tHi);
  const av1: number = Math.max(
    v1Lo < 0 ? -v1Lo : v1Lo,
    v1Hi < 0 ? -v1Hi : v1Hi,
  );
  const v2Lo: number = addLo(c1, addLo(2 * c2tLo, threeC3t2Lo));
  const v2Hi: number = addHi(c1, addHi(2 * c2tHi, threeC3t2Hi));
  const av2: number = Math.max(
    v2Lo < 0 ? -v2Lo : v2Lo,
    v2Hi < 0 ? -v2Hi : v2Hi,
  );

  return {
    min: Math.min(b0Lo, b1Lo, b2Lo, b3Lo),
    max: Math.max(b0Hi, b1Hi, b2Hi, b3Hi),
    maxAbsRate: av0 > av1 ? (av0 > av2 ? av0 : av2) : av1 > av2 ? av1 : av2,
  };
}

function stepOut(value: number, upper: boolean): number {
  // Keep an open bound when curve evaluation overflows.
  if (Math.abs(value) === Infinity) return value;
  if (upper && value === Number.MAX_VALUE) return Infinity;
  if (!upper && value === -Number.MAX_VALUE) return -Infinity;
  return adjacentFloat64(value, upper);
}

function addLo(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  return stepOut(a + b, false);
}

function addHi(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  return stepOut(a + b, true);
}

function div3Lo(x: number): number {
  if (x === 0) return 0;
  return stepOut(x / 3, false);
}

function div3Hi(x: number): number {
  if (x === 0) return 0;
  return stepOut(x / 3, true);
}

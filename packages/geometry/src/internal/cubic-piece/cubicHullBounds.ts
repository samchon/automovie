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
  const [d1Lo, d1Hi] = mulExactScalar(c1, seconds);
  const [t2Lo, t2Hi] = mulExactScalar(seconds, seconds);
  const [d2Lo, d2Hi] = mulScalarInterval(c2, t2Lo, t2Hi);
  const [t3Lo, t3Hi] = mulScalarInterval(seconds, t2Lo, t2Hi);
  const [d3Lo, d3Hi] = mulScalarInterval(c3, t3Lo, t3Hi);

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
  const [c2tLo, c2tHi] = mulExactScalar(c2, seconds);
  const [c3t2Lo, c3t2Hi] = mulScalarInterval(c3, t2Lo, t2Hi);
  const [threeC3t2Lo, threeC3t2Hi] = mulScalarInterval(3, c3t2Lo, c3t2Hi);

  const av0: number = c1 < 0 ? -c1 : c1;
  const v1Lo: number = addLo(c1, c2tLo);
  const v1Hi: number = addHi(c1, c2tHi);
  const av1: number = Math.max(v1Lo < 0 ? -v1Lo : v1Lo, v1Hi < 0 ? -v1Hi : v1Hi);
  const v2Lo: number = addLo(c1, addLo(2 * c2tLo, threeC3t2Lo));
  const v2Hi: number = addHi(c1, addHi(2 * c2tHi, threeC3t2Hi));
  const av2: number = Math.max(v2Lo < 0 ? -v2Lo : v2Lo, v2Hi < 0 ? -v2Hi : v2Hi);

  return {
    min: Math.min(b0Lo, b1Lo, b2Lo, b3Lo),
    max: Math.max(b0Hi, b1Hi, b2Hi, b3Hi),
    maxAbsRate: av0 > av1 ? (av0 > av2 ? av0 : av2) : av1 > av2 ? av1 : av2,
  };
}

function stepOut(value: number, upper: boolean): number {
  if (!Number.isFinite(value)) return value;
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

function mulExactScalar(a: number, b: number): readonly [number, number] {
  if (a === 0 || b === 0) return [0, 0];
  if (a === 1) return [b, b];
  if (b === 1) return [a, a];
  const p: number = a * b;
  return [stepOut(p, false), stepOut(p, true)];
}

function mulScalarInterval(
  s: number,
  lo: number,
  hi: number,
): readonly [number, number] {
  if (s === 0 || (lo === 0 && hi === 0)) return [0, 0];
  if (s === 1) return [lo, hi];
  const a: number = s * lo;
  const b: number = s * hi;
  return a <= b
    ? [stepOut(a, false), stepOut(b, true)]
    : [stepOut(b, false), stepOut(a, true)];
}

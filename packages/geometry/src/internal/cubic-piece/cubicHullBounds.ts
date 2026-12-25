import type { ICubicHullBounds } from "./ICubicHullBounds";

/**
 * Compute cheap Bernstein convex-hull `[min, max, maxAbsRate]` bounds for a power-basis cubic
 * `c0 + c1*u + c2*u^2 + c3*u^3` over `[0, seconds]` without root finding or square roots.
 *
 * By the convex-hull property of Bezier/Bernstein polynomials, every value on `[0, seconds]`
 * lies within `[min, max]`, and every speed `|p'(u)|` is bounded by `maxAbsRate`.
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
  const d1: number = c1 * seconds;
  const d2: number = c2 * seconds * seconds;
  const d3: number = c3 * seconds * seconds * seconds;
  const b0: number = c0;
  const b1: number = c0 + d1 / 3;
  const b2: number = c0 + (2 * d1 + d2) / 3;
  const b3: number = c0 + d1 + d2 + d3;

  const v0: number = c1;
  const v1: number = c1 + c2 * seconds;
  const v2: number = c1 + 2 * c2 * seconds + 3 * c3 * seconds * seconds;
  const av0: number = v0 < 0 ? -v0 : v0;
  const av1: number = v1 < 0 ? -v1 : v1;
  const av2: number = v2 < 0 ? -v2 : v2;

  return {
    min: Math.min(b0, b1, b2, b3),
    max: Math.max(b0, b1, b2, b3),
    maxAbsRate: av0 > av1 ? (av0 > av2 ? av0 : av2) : av1 > av2 ? av1 : av2,
  };
}

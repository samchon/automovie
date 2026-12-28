import { writeInteriorQuadraticRoots } from "./writeInteriorQuadraticRoots";

// Synchronous scratch for up to 2 scalar roots (no callbacks; overwritten on every call).
const ROOT_SCRATCH: Float64Array = new Float64Array(2);

/**
 * The whole way that a cubic goes between `from` and `to`, forth and back: the sum of
 * the differences between its ends and the places where it turns back (total variation
 * split at stationary points where `p'(u) = 0`).
 *
 * @reference Rudin (1976), "Principles of Mathematical Analysis", 3rd ed., §6
 *   (total variation of piecewise-monotone C^1 functions); Farin (2002), "Curves
 *   and Surfaces for CAGD", §4.
 */
export function cubicTravel(
  coefficients: Float64Array,
  offset: number,
  from: number,
  to: number,
): number {
  const c0: number = coefficients[offset]!;
  const c1: number = coefficients[offset + 1]!;
  const c2: number = coefficients[offset + 2]!;
  const c3: number = coefficients[offset + 3]!;
  let before: number = ((c3 * from + c2) * from + c1) * from + c0;
  let way: number = 0;
  const length: number = to - from;
  if (length > 0) {
    const count: 0 | 1 | 2 = writeInteriorQuadraticRoots(
      3 * c3 * length * length,
      (2 * c2 + 6 * c3 * from) * length,
      (3 * c3 * from + 2 * c2) * from + c1,
      ROOT_SCRATCH,
    );
    for (let i: number = 0; i < count; ++i) {
      const u: number = from + ROOT_SCRATCH[i]! * length;
      const value: number = ((c3 * u + c2) * u + c1) * u + c0;
      way += Math.abs(value - before);
      before = value;
    }
  }
  const endValue: number = ((c3 * to + c2) * to + c1) * to + c0;
  way += Math.abs(endValue - before);
  return way;
}

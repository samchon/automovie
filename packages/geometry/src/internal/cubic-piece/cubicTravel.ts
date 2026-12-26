import { interiorQuadraticRoots } from "../polynomial-roots/interiorQuadraticRoots";
import { cubicValue } from "./cubicValue";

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
  let before: number = cubicValue(coefficients, offset, from);
  let way: number = 0;
  const length: number = to - from;
  if (length > 0) {
    const c1: number = coefficients[offset + 1]!;
    const c2: number = coefficients[offset + 2]!;
    const c3: number = coefficients[offset + 3]!;
    const shares: number[] = interiorQuadraticRoots(
      3 * c3 * length * length,
      (2 * c2 + 6 * c3 * from) * length,
      (3 * c3 * from + 2 * c2) * from + c1,
    );
    if (shares.length === 2 && shares[0]! > shares[1]!) {
      const tmp: number = shares[0]!;
      shares[0] = shares[1]!;
      shares[1] = tmp;
    }
    for (let i: number = 0; i < shares.length; ++i) {
      const value: number = cubicValue(
        coefficients,
        offset,
        from + shares[i]! * length,
      );
      way += Math.abs(value - before);
      before = value;
    }
  }
  const endValue: number = cubicValue(coefficients, offset, to);
  way += Math.abs(endValue - before);
  return way;
}

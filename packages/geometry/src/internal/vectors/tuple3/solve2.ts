import { NESTED_COORDINATE_OPERATIONS } from "../../scalar-arithmetic/NESTED_COORDINATE_OPERATIONS";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";

/**
 * Cramer's rule on [[a, b], [c, d]] x = r. Null when the determinant is no
 * greater than its own rounding.
 *
 * Each entry may be a dot product of two vectors of nested coordinates: both
 * factors, one product and two sums. The determinant multiplies two entries and
 * subtracts.
 */
export function solve2(
  a: number,
  b: number,
  c: number,
  d: number,
  r: readonly [number, number],
): [number, number] | null {
  const det: number = a * d - b * c;
  const entry: number = 2 * NESTED_COORDINATE_OPERATIONS + 3;
  const size: number = Math.abs(a * d) + Math.abs(b * c);
  if (Math.abs(det) <= roundingBound(2 * entry + 3, size)) return null;
  return [(r[0] * d - b * r[1]) / det, (a * r[1] - c * r[0]) / det];
}

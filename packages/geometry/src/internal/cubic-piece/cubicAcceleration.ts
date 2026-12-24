/** Evaluate the second derivative of the cubic that begins at `offset`, at `u`. */
export function cubicAcceleration(
  coefficients: Float64Array,
  offset: number,
  u: number,
): number {
  return 6 * coefficients[offset + 3]! * u + 2 * coefficients[offset + 2]!;
}

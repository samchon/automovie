/** Evaluate the first derivative of the cubic that begins at `offset`, at `u`. */
export function cubicRate(
  coefficients: Float64Array,
  offset: number,
  u: number,
): number {
  return (
    (3 * coefficients[offset + 3]! * u + 2 * coefficients[offset + 2]!) * u +
    coefficients[offset + 1]!
  );
}

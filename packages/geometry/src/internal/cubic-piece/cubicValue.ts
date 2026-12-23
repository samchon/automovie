/** Evaluate the cubic whose four coefficients begin at `offset`, at `u`. */
export function cubicValue(
  coefficients: Float64Array,
  offset: number,
  u: number,
): number {
  return (
    ((coefficients[offset + 3]! * u + coefficients[offset + 2]!) * u +
      coefficients[offset + 1]!) *
      u +
    coefficients[offset]!
  );
}

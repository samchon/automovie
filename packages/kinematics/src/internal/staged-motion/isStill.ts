/**
 * Whether the pieces of a curve hold one value: no coefficient of a power of the time,
 * and the same constants in each piece.
 *
 * @param coefficients Four numbers for each component of each piece.
 * @param width Number of components.
 */
export function isStill(coefficients: Float64Array, width: number): boolean {
  return coefficients.every(
    (value, index) => value === (index % 4 === 0 ? coefficients[index % (4 * width)]! : 0),
  );
}

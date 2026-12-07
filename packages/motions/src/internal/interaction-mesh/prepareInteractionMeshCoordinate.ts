/**
 * A sparse linear coordinate.
 *
 * @param index Which coordinates it reads.
 * @param coef Their coefficients.
 * @returns The reader of the coordinate's value.
 */
export function prepareInteractionMeshCoordinate(
  index: readonly number[],
  coef: readonly number[],
): (x: Float64Array) => number {
  return (x: Float64Array): number => {
    let value: number = 0;
    for (const [i, c] of index.entries()) value += coef[i]! * x[c]!;
    return value;
  };
}

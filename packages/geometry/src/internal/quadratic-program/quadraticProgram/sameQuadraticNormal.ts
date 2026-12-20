/**
 * Tell whether two sparse normals have the same indices and weights.
 *
 * @param a Index and weight pairs of the first normal.
 * @param b Index and weight pairs of the second normal.
 * @returns Whether both have the same length and pairs in the same order.
 */
export function sameQuadraticNormal(
  a: readonly (readonly number[])[],
  b: readonly (readonly number[])[],
): boolean {
  let same: boolean = a.length === b.length;
  for (let column: number = 0; same && column < a.length; column++)
    same =
      a[column]![0] === b[column]![0] && a[column]![1] === b[column]![1];
  return same;
}

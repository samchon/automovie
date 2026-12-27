import { decomposeDirections } from "./decomposeDirections";

/**
 * List the directions that no row holds, each of length 1 and across all others.
 *
 * @param held Rows that keep their value, none of them zero.
 * @param size Number of unknowns.
 * @param rounding Part of the greatest value below which another one counts as rounding.
 */
export function listFree(
  held: readonly Float64Array[],
  size: number,
  rounding: number,
): readonly (readonly number[])[] {
  if (held.length === 0)
    return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (
      _one,
      column,
    ) => (row === column ? 1 : 0)));
  const { singularValues, rightColumns } = decomposeDirections(held);
  return rightColumns.filter(
    (_, index) => (singularValues[index] ?? 0) <= rounding * singularValues[0]!,
  );
}

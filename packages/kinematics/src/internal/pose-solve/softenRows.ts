/**
 * Give each soft row one more unknown of the cost 1, which takes what the row is not followed in.
 *
 * With the least weighted squares of all unknowns the row then gives way as one that is damped by
 * the square of its softness.
 *
 * @param softness Change of each row with its own unknown, 0 for a row that is kept.
 * @returns The rows, wider by one place for each soft one, behind the places that they had.
 */
export function softenRows(
  changes: readonly Float64Array[],
  softness: Float64Array,
): readonly Float64Array[] {
  const places: Int32Array = new Int32Array(changes.length).fill(-1);
  let more: number = 0;
  softness.forEach((soft: number, index: number): void => {
    if (soft !== 0) places[index] = more++;
  });
  if (more === 0) return changes;
  return changes.map((change: Float64Array, index: number): Float64Array => {
    const wide: Float64Array = new Float64Array(change.length + more);
    wide.set(change);
    if (places[index]! >= 0)
      wide[change.length + places[index]!] = softness[index]!;
    return wide;
  });
}

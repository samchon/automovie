/**
 * Return the largest absolute entry of the source rows.
 *
 * The pivot gate scales by it, so read the caller's rows before elimination.
 */
export function largestDenseEntry(
  rows: readonly (readonly number[])[],
): number {
  let largest: number = 0;
  for (const row of rows)
    for (const value of row) largest = Math.max(largest, Math.abs(value));
  return largest;
}

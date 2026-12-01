/*
 * Preserve the original source-entry scan before any pivot is considered.
 * The pivot gate scales by this largest absolute source entry, so the scan
 * runs over the caller's rows, never over the eliminated copy.
 */
export function largestDenseEntry(
  rows: readonly (readonly number[])[],
): number {
  let largest: number = 0;
  for (const row of rows)
    for (const value of row) largest = Math.max(largest, Math.abs(value));
  return largest;
}

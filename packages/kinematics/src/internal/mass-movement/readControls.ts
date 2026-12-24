/**
 * Read a polynomial from its control numbers.
 *
 * @param part Place in its length, from 0 to 1.
 * @reference de Casteljau's rule: neighbours are averaged until one number is left, which
 *   never leaves their hull.
 */
export function readControls(
  controls: readonly number[],
  part: number,
): number {
  let row: readonly number[] = controls;
  while (row.length > 1)
    row =
      row.slice(1).map((next, index) => (1 - part) * row[index]! + part * next);
  return row[0]!;
}

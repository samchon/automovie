/**
 * A number of a table that is linear between its rows and constant beyond them.
 *
 * @param rows The rows behind each other, the argument first and strictly rising.
 * @param stride Numbers of one row.
 * @param column Which number of a row is read.
 */
export function readClipRow(
  rows: Float64Array,
  stride: number,
  at: number,
  column: number,
): number {
  const count: number = rows.length / stride;
  let low: number = 0;
  let high: number = count;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    if (rows[mid * stride]! < at) low = mid + 1;
    else high = mid;
  }
  const row: number = low;
  if (row === 0) return rows[column]!;
  const below: number = (row - 1) * stride;
  if (row === count) return rows[below + column]!;
  const above: number = row * stride;
  const share: number = (at - rows[below]!) / (rows[above]! - rows[below]!);
  return rows[below +
    column]! +
    share * (rows[above +
    column]! -
    rows[below +
    column]!);
}

/**
 * Give the line between the two rows of a table around a value. Beyond its rows a table
 * keeps the value of its nearest one.
 *
 * @param rows Rows of `width` numbers, the leading one first and rising.
 * @param column Which number of a row is read.
 */
export function tableLine(
  rows: Float64Array,
  width: number,
  column: number,
  value: number,
): ITableLine {
  const count: number = rows.length / width;
  let lowIndex: number = 0;
  let highIndex: number = count;
  while (lowIndex < highIndex) {
    const mid: number = (lowIndex + highIndex) >>> 1;
    if (rows[mid * width]! <= value) lowIndex = mid + 1;
    else highIndex = mid;
  }
  const row: number = lowIndex;
  const low: number = width * Math.max(row - 1, 0);
  const high: number = width * Math.min(row, count - 1);
  const rise: number = low === high
    ? 0
    : (rows[high + column]! - rows[low + column]!) / (rows[high]! - rows[low]!);
  return { base: rows[low + column]! - rise * rows[low]!, rise };
}

/** The line that a table follows around one value: what it has at 0, and its rise. */
interface ITableLine {
  readonly base: number;
  readonly rise: number;
}

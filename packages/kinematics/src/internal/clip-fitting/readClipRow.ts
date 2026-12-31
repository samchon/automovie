import type { IAutoMovieRigRange } from "@automovie/interface";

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
): number;
/** Intersect both columns of a dependent range using one bracket. */
export function readClipRow(rows: Float64Array, stride: number, at: number, column: IAutoMovieRigRange): IAutoMovieRigRange;
export function readClipRow(
  rows: Float64Array,
  stride: number,
  at: number,
  column: number | IAutoMovieRigRange,
): number | IAutoMovieRigRange {
  const count: number = rows.length / stride;
  let low: number = 0;
  let high: number = count;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    if (rows[mid * stride]! < at) low = mid + 1;
    else high = mid;
  }
  const below = (low - 1) * stride;
  const above = low * stride;
  const outside = low === 0 || low === count;
  const left = outside ? 0 : rows[below]!;
  const share = outside ? 0 : (at - left) / (rows[above]! - left);
  const read = (i: number) => {
    if (low === 0) return rows[i]!;
    const a = rows[below + i]!;
    return low === count ? a : a + share * (rows[above + i]! - a);
  };
  return typeof column === "number" ? read(column) : {
    least: Math.max(column.least, read(1)),
    most: Math.min(column.most, read(2)),
  };
}

import type { IRigRow } from "./IRigRow";

/**
 * Read a number of a table that is linear between its rows and constant beyond them.
 *
 * @param rows The rows behind each other, the argument first and strictly rising.
 * @param stride Numbers of one row.
 * @param column Which number of a row is read.
 */
export function readRigRow(
  rows: Float64Array,
  stride: number,
  at: number,
  column: number,
): IRigRow {
  const count: number = rows.length / stride;
  let above: number = 0;
  if (count <= 16) {
    while (above < count && rows[above * stride]! <= at) ++above;
  } else {
    let lo: number = 0;
    let hi: number = count;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (rows[mid * stride]! <= at) lo = mid + 1;
      else hi = mid;
    }
    above = lo;
  }
  const growing: number = rowSlope(rows, stride, count, column, above - 1);
  if (above === 0) return { value: rows[column]!, falling: 0, growing };
  const below: number = (above - 1) * stride;
  const past: number = at - rows[below]!;
  return {
    value:
      past === 0 || above === count
        ? rows[below + column]!
        : rows[below + column]! + growing * past,
    falling:
      past === 0 ? rowSlope(rows, stride, count, column, above - 2) : growing,
    growing,
  };
}

function rowSlope(
  rows: Float64Array,
  stride: number,
  count: number,
  column: number,
  row: number,
): number {
  if (row < 0 || row > count - 2) return 0;
  const from: number = row * stride;
  const to: number = from + stride;
  return (rows[to +
    column]! -
    rows[from +
    column]!) /
    (rows[to]! -
    rows[from]!);
}

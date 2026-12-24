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
  while (above < count && rows[above * stride]! <= at) ++above;
  const growing: number = slope(above - 1);
  if (above === 0) return { value: rows[column]!, falling: 0, growing };
  const below: number = (above - 1) * stride;
  const past: number = at - rows[below]!;
  return {
    value: past === 0 || above === count
      ? rows[below + column]!
      : rows[below + column]! + growing * past,
    falling: past === 0 ? slope(above - 2) : growing,
    growing,
  };

  /** Slope between a row and the next one. */
  function slope(row: number): number {
    if (row < 0 || row > count - 2) return 0;
    const [from, to]: readonly [number, number] = [
      row * stride,
      (row + 1) * stride,
    ];
    return (rows[to +
      column]! -
      rows[from +
      column]!) /
      (rows[to]! -
      rows[from]!);
  }
}

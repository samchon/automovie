import type { IRigRow } from "./IRigRow";
import { firstRigRowAbove } from "./firstRigRowAbove";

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
  above: number = firstRigRowAbove(rows, stride, at),
): IRigRow {
  const count: number = rows.length / stride;
  const growing: number = rowSlope(rows, stride, count, column, above - 1);
  if (above === 0) return { value: rows[column]!, falling: 0, growing };
  const below: number = (above - 1) * stride;
  const past: number = at - rows[below]!;
  return {
    value:
      past === 0 || above === count
        ? rows[below + column]!
        : between(rows[below + column]!, rows[above * stride + column]!,
          rows[below]!, rows[above * stride]!, at, growing),
    falling:
      past === 0 ? rowSlope(rows, stride, count, column, above - 2) : growing,
    growing,
  };
}

function between(a: number, b: number, x: number, y: number, at: number, slope: number): number {
  const span = y - x;
  const value = a + slope * (at - x);
  if (Number.isFinite(span) && Number.isFinite(value) && (slope !== 0 || a === b))
    return Math.min(Math.max(a, b), Math.max(Math.min(a, b), value));
  const share = span === Infinity
    ? (at / 2 - x / 2) / (y / 2 - x / 2)
    : (at - x) / span;
  return (1 - share) * a + share * b;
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
  const rise = rows[to + column]! - rows[from + column]!;
  const run = rows[to]! - rows[from]!;
  if (run < Infinity && Math.abs(rise) < Infinity) return rise / run;
  return (rows[to + column]! / 2 - rows[from + column]! / 2) /
    (rows[to]! / 2 - rows[from]! / 2);
}

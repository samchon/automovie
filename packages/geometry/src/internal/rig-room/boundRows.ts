import type { IAutoMovieRigRange } from "@automovie/interface";

import { readRigRow } from "./readRigRow";

/** Bound the value of a table of two columns, linear between its rows, over an interval of its argument. */
export function boundRows(
  rows: Float64Array,
  { least, most }: IAutoMovieRigRange,
): IRowBounds {
  const passed: number[] = [readRigRow(rows, 2, least, 1).value];
  let steepest: number = least === most
    ? 0
    : Math.abs(readRigRow(rows, 2, least, 1).growing);
  for (let row: number = 0; row < rows.length; row += 2) {
    if (!(rows[row]! > least && rows[row]! < most)) continue;
    passed.push(rows[row + 1]!);
    steepest =
      Math.max(steepest, Math.abs(readRigRow(rows, 2, rows[row]!, 1).growing));
  }
  passed.push(readRigRow(rows, 2, most, 1).value);
  return {
    least: Math.min(...passed),
    most: Math.max(...passed),
    way: passed.reduce(
      (sum, value, index) => (index === 0
        ? sum
        : sum + Math.abs(value - passed[index - 1]!)),
      0,
    ),
    steepest,
  };
}

/** What a table of two columns gives while its argument lies in an interval. */
interface IRowBounds extends IAutoMovieRigRange {
  /** Length of the way of the value while the argument goes once through. */
  readonly way: number;

  /** Size of the steepest slope on that way. */
  readonly steepest: number;
}

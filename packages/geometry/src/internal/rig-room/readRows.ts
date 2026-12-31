import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigRow } from "./IRigRow";
import { readRigRow } from "./readRigRow";
import { rigRowTurn } from "./rigRowTurn";

/**
 * Read a table of two columns, linear between its rows.
 *
 * One that repeats is one round of an argument that goes on without end, and each round adds the
 * way from the first value to the last one. Any other keeps its value beyond the outer rows.
 */
export function readRows(
  { rows, repeats }: IAutoMovieResolvedRig.IRows,
  at: number,
): IRigRow {
  if (!repeats) return readRigRow(rows, 2, at, 1);
  const last: number = rows.length - 2;
  const first: number = rows[0]!;
  const { own, shift } = rigRowTurn(rows, at);
  const { value, falling, growing }: IRigRow = readRigRow(rows, 2, own, 1);
  return {
    value: value + shift,
    falling: own === first
      ? readRigRow(rows, 2, rows[last]!, 1).falling
      : falling,
    growing,
  };
}

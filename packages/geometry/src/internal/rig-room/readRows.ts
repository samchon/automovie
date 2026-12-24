import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigRow } from "./IRigRow";
import { readRigRow } from "./readRigRow";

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
  const [first, round]: readonly [number, number] = [
    rows[0]!,
    rows[last]! - rows[0]!,
  ];
  let rounds: number = Math.floor((at - first) / round);
  let own: number = Math.max(first, at - rounds * round);
  // The end of a round is the begin of the next one, also where rounding misses it.
  if (own >= rows[last]!) [rounds, own] = [rounds + 1, first];
  const { value, falling, growing }: IRigRow = readRigRow(rows, 2, own, 1);
  return {
    value: value + rounds * (rows[last + 1]! - rows[1]!),
    falling: own === first
      ? readRigRow(rows, 2, rows[last]!, 1).falling
      : falling,
    growing,
  };
}

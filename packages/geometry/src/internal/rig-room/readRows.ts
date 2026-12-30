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


/** Reduce an argument once for both the sampled value and the interval walk. */
export function rigRowTurn(
  rows: Float64Array,
  at: number,
): { rounds: number; own: number; shift: number } {
  const first = rows[0]!;
  const end = rows[rows.length - 2]!;
  const round = end - first;
  const gain = rows[rows.length - 1]! - rows[1]!;
  if (at >= first && at < end) return { rounds: 0, own: at, shift: 0 };
  if (at === end) return { rounds: 1, own: first, shift: gain };
  const delta = at - first;
  let rounds = Math.floor(Number.isFinite(delta) && Number.isFinite(round)
    ? delta / round
    : (at / 2 - first / 2) / (end / 2 - first / 2));
  let own = at - rounds * round;
  if (!Number.isSafeInteger(rounds) || !Number.isFinite(own)) {
    // A large quotient loses its fractional part before the multiplication.
    if (Number.isFinite(round)) {
      const rest = (at % round - first % round) % round;
      own = first + (rest < 0 ? rest + round : rest);
    } else own = (at / 2 - rounds * (end / 2 - first / 2)) * 2;
  }
  if (own >= end) {
    ++rounds;
    own = first;
  }
  const shift = gain === 0 || rounds === 0 ? 0 : Number.isFinite(rounds)
    ? rounds * gain
    : (at * gain) / round - (first * gain) / round;
  return { rounds, own: Math.max(first, own), shift };
}

import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { enterRow } from "./enterRow";
import { leastDistance } from "./leastDistance";

/**
 * Serve the rows `start` to `end` as far as all rows before them allow.
 *
 * Afterwards the misses are those of least squares: the softness that made them
 * possible is taken out by moving the centre to the answer and asking again.
 *
 * @returns Whether a miss was found to its last digit (`"exact"`), none needed
 * that (`"met"`), or the rounds were used up.
 * @reference [DAQP](https://github.com/darnstrom/daqp): proximal hierarchical rank solve.
 */
export function serveRank(
  state: IRankedState,
  start: number,
  end: number,
  seed: Int32Array | null = null,
): "exact" | "met" | "rounds" {
  const {
    rows,
    rowFirst,
    rowLast,
    least,
    most,
    status,
    side,
    held,
    soft,
    vector,
    size,
    settled,
    misses,
  } = state;
  for (let row: number = start; row < end; ++row) {
    soft[row] = 1;
    if (status[row] === 0 && most[row]! - least[row]! < RANKED_LIMITS.width) {
      held[row] = 1;
      side[row] = 1;
      enterRow(state, row, 0);
    }
  }
  let seeded: boolean = false;
  if (seed !== null && seed.length > 0) {
    for (let i: number = 0; i < seed.length; ++i) {
      const local: number = seed[i]!;
      if (local < 0 || local >= end - start) continue;
      const row: number = start + local;
      if (status[row] !== 0) continue;
      const entries: Float64Array = rows[row]!;
      const lo: number = Math.max(settled, rowFirst[row]!);
      const hi: number = rowLast[row]!;
      let value: number = 0;
      if (lo === hi) value = entries[lo]! * vector[lo]!;
      else
        for (let column: number = lo; column <= hi; ++column)
          value += entries[column]! * vector[column]!;
      let edge: number = 0;
      if (value > most[row]! + RANKED_LIMITS.violation) edge = 1;
      else if (value < least[row]! - RANKED_LIMITS.violation) edge = -1;
      else continue;
      side[row] = edge;
      enterRow(state, row, 0);
      if (state.factor.singularIndex >= 0) {
        state.factor.removeRow(state.factor.singularIndex);
        state.active.pop();
        state.multipliers.pop();
        status[row] = 0;
      } else {
        seeded = true;
      }
    }
  }
  if (leastDistance(state, end, seeded) !== "met") return "rounds";

  const move = (by: Float64Array, sign: number): void => {
    for (let row: number = 0; row < end; ++row) {
      if (status[row] === 2) continue;
      const entries: Float64Array = rows[row]!;
      const lo: number = Math.max(settled, rowFirst[row]!);
      const hi: number = rowLast[row]!;
      if (lo > hi) continue;
      let value: number = 0;
      if (lo === hi) value = entries[lo]! * by[lo]!;
      else
        for (let column: number = lo; column <= hi; ++column)
          value += entries[column]! * by[column]!;
      least[row] = least[row]! + sign * value;
      most[row] = most[row]! + sign * value;
    }
  };
  const centre: Float64Array = new Float64Array(size);
  let exact: boolean = false;
  for (
    let round: number = 0;
    round < state.exactRounds && !exact;
    ++round
  ) {
    if (!state.active.some((row: number, position: number): boolean =>
      soft[row] === 1 && Math.abs(RANKED_LIMITS.softness * state.multipliers[position]!) > state.exact)) break;
    move(vector, -1);
    let step: number = 0;
    let way: number = 0;
    for (let column: number = settled; column < size; ++column) {
      const value: number = vector[column]!;
      centre[column] = centre[column]! + value;
      step += value * value;
      way += centre[column]! * centre[column]!;
      vector[column] = 0;
    }
    exact = round > 0 && step <= state.exactStep * way;
    if (!exact && leastDistance(state, end) !== "met") return "rounds";
  }
  move(centre, 1);
  for (let column: number = settled; column < size; ++column)
    vector[column] = vector[column]! + centre[column]!;
  state.active.forEach((row: number, position: number): void => {
    if (soft[row])
      misses[row] = RANKED_LIMITS.softness * state.multipliers[position]!;
  });
  return exact ? "exact" : "met";
}

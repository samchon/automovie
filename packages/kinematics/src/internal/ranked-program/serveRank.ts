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
 * @reference darnstrom/daqp 23adf78c95d9 `src/hierarchical.c`
 * `daqp_hq_proximal` (MIT). All rows with one value enter at once, and the
 * softness is taken out however small the miss is.
 */
export function serveRank(
  state: IRankedState,
  start: number,
  end: number,
): "exact" | "met" | "rounds" {
  const { rows, least, most, status, side, held, soft, vector, size, settled, misses } = state;
  for (let row: number = start; row < end; ++row) {
    soft[row] = 1;
    if (status[row] === 0 && most[row]! - least[row]! < RANKED_LIMITS.width) {
      held[row] = 1;
      side[row] = 1;
      enterRow(state, row, 0);
    }
  }
  if (leastDistance(state, end) !== "met") return "rounds";

  const move = (by: Float64Array, sign: number): void => {
    for (let row: number = 0; row < end; ++row) {
      if (status[row] === 2) continue;
      const entries: Float64Array = rows[row]!;
      let value: number = 0;
      for (let column: number = settled; column < size; ++column)
        value += entries[column]! * by[column]!;
      least[row] = least[row]! + sign * value;
      most[row] = most[row]! + sign * value;
    }
  };
  const centre: Float64Array = new Float64Array(size);
  let exact: boolean = false;
  for (
    let round: number = 0;
    round < RANKED_LIMITS.exactRounds && !exact;
    ++round
  ) {
    if (!state.active.some((row: number, position: number): boolean =>
      soft[row] === 1 && Math.abs(RANKED_LIMITS.softness * state.multipliers[position]!) > RANKED_LIMITS.exact)) break;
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
    exact = round > 0 && step <= RANKED_LIMITS.exactStep * way;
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

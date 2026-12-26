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
): "exact" | "met" | "rounds" {
  const {
    rows,
    diagCol,
    diagVal,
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
  if (leastDistance(state, end) !== "met") return "rounds";

  const move = (by: Float64Array, sign: number): void => {
    for (let row: number = 0; row < end; ++row) {
      if (status[row] === 2) continue;
      const entries: Float64Array | null = rows[row]!;
      let value: number = 0;
      if (entries === null) {
        const col: number = diagCol[row]!;
        if (col < settled) continue;
        value = diagVal[row]! * by[col]!;
      } else {
        const lo: number = Math.max(settled, rowFirst[row]!);
        const hi: number = rowLast[row]!;
        if (lo > hi) continue;
        if (lo === hi) value = entries[lo]! * by[lo]!;
        else
          for (let column: number = lo; column <= hi; ++column)
            value += entries[column]! * by[column]!;
      }
      least[row] = least[row]! + sign * value;
      most[row] = most[row]! + sign * value;
    }
  };
  let centre: Float64Array | null = null;
  let exact: boolean = false;
  for (
    let round: number = 0;
    round < state.exactRounds && !exact;
    ++round
  ) {
    const activeRows: readonly number[] = state.active;
    const activeMults: readonly number[] = state.multipliers;
    let needsExact: boolean = false;
    for (let position: number = 0; position < activeRows.length; ++position) {
      const row: number = activeRows[position]!;
      if (
        soft[row] === 1 &&
        Math.abs(RANKED_LIMITS.softness * activeMults[position]!) > state.exact
      ) {
        needsExact = true;
        break;
      }
    }
    if (!needsExact) break;
    if (centre === null) centre = new Float64Array(size);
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
  if (centre !== null) {
    move(centre, 1);
    for (let column: number = settled; column < size; ++column)
      vector[column] = vector[column]! + centre[column]!;
  }
  const finalActive: readonly number[] = state.active;
  const finalMults: readonly number[] = state.multipliers;
  for (let position: number = 0; position < finalActive.length; ++position) {
    const row: number = finalActive[position]!;
    if (soft[row])
      misses[row] = RANKED_LIMITS.softness * finalMults[position]!;
  }
  return exact ? "exact" : "met";
}

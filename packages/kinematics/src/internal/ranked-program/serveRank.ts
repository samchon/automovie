import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { enterRow } from "./enterRow";
import { leastDistance } from "./leastDistance";

/**
 * Serve the rows `start` to `end` as far as all rows before them allow.
 *
 * Ordinary ranks refine away the numerical softness by recentering on their answer.
 * A damped preference takes one Levenberg-Marquardt step about the stronger
 * solution. The next rank inherits only the achieved rows, so it can still move
 * in their null space.
 *
 * @returns Whether a miss was found to its last digit (`"exact"`), none needed
 * that (`"met"`), or the rounds were used up.
 * @reference [DAQP](https://github.com/darnstrom/daqp): proximal hierarchical rank solve.
 * @reference [Sugihara](https://doi.org/10.7210/jrsj.29.269) squared residual damping with a positive bias.
 */
export function serveRank(
  state: IRankedState,
  start: number,
  end: number,
  damp: boolean = false,
  sides?: Int8Array,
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
  let softness: number = RANKED_LIMITS.softness;
  if (damp) {
    centre = vector.slice();
    move(centre, -1);
    vector.fill(0, settled);
    // Use the mean squared residual left in this component. The mean inverse
    // cost cancels the common weight factor introduced by row normalization.
    let error: number = 0;
    for (let row: number = start; row < end; ++row) {
      const miss: number = Math.max(0, least[row]!, -most[row]!);
      error += miss * miss;
    }
    let inverse: number = 0;
    for (const value of state.invSqrtWeights) inverse += value * value;
    softness += (error / (end - start)) * (inverse / size);
  }
  for (let row: number = start; row < end; ++row) {
    soft[row] = 1;
    if (status[row] === 0 && most[row]! - least[row]! < RANKED_LIMITS.width) {
      held[row] = 1;
      side[row] = 1;
      enterRow(state, row, 0, softness);
    }
  }
  // Re-enter ordinary inequalities after the equalities. Their multipliers
  // start at zero so a side that no longer presses can leave immediately.
  if (sides !== undefined && !damp)
    for (let row: number = start; row < end; ++row) {
      const edge: number = sides[row - start] ?? 0;
      if (status[row] !== 0 || edge === 0 || rowLast[row]! < settled) continue;
      if (edge < 0 ? least[row] === -Infinity : most[row] === Infinity)
        continue;
      side[row] = edge;
      enterRow(state, row, 0, softness);
    }
  if (leastDistance(state, end, softness) !== "met") {
    if (centre !== null) move(centre, 1);
    return "rounds";
  }
  let exact: boolean = false;
  const residuals: Float64Array = new Float64Array(end - start);
  for (
    let round: number = 0;
    !damp && round < state.exactRounds && !exact;
    ++round
  ) {
    state.work?.debit("operations");
    const activeRows: readonly number[] = state.active;
    const activeMults: readonly number[] = state.multipliers;
    let needsExact: boolean = false;
    // A row in conflict keeps its miss from round to round. One that can be met loses it.
    let closes: boolean = false;
    for (let position: number = 0; position < activeRows.length; ++position) {
      const row: number = activeRows[position]!;
      if (soft[row] !== 1) continue;
      const left: number = Math.abs(
        RANKED_LIMITS.softness * activeMults[position]!,
      );
      const missed: boolean = left > state.miss * state.factors[row]!;
      if (missed || left > state.exact) needsExact = true;
      if (missed && left < residuals[row - start]! / 2) closes = true;
      residuals[row - start] = left;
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
    exact = round > 0 && !closes && step <= state.exactStep * way;
    if (!exact && leastDistance(state, end) !== "met") return "rounds";
  }
  if (centre !== null) {
    move(centre, 1);
    for (let column: number = settled; column < size; ++column)
      vector[column] = vector[column]! + centre[column]!;
  }
  const finalActive: readonly number[] = state.active;
  const finalMults: number[] = state.multipliers;
  for (let position: number = 0; position < finalActive.length; ++position) {
    const row: number = finalActive[position]!;
    const load: number = softness * finalMults[position]!;
    if (soft[row]) misses[row] = load;
    // Pressure attribution reads multipliers in the ordinary rank's units.
    if (damp) finalMults[position] = load / RANKED_LIMITS.softness;
  }
  return exact ? "exact" : "met";
}

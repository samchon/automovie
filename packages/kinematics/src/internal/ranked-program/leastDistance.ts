import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { enterRow } from "./enterRow";
import { releaseRow } from "./releaseRow";

/**
 * Find the shortest vector that keeps the first `end` rows in their bounds.
 *
 * It starts from the rows that are at a bound already. A row that may be missed
 * gives way in the measure of its softness.
 *
 * @returns `"met"`, `"none"` when the rows contradict each other, or `"rounds"`
 * when the changes are used up or bring no progress.
 * @reference darnstrom/daqp 23adf78c95d9 `src/daqp.c` `daqp_ldp` and
 * `src/auxiliary.c` `daqp_compute_CSP`, `daqp_compute_primal_and_fval`,
 * `daqp_add_infeasible` (MIT).
 */
export function leastDistance(
  state: IRankedState,
  end: number,
): "met" | "none" | "rounds" {
  const { rows, least, most, status, side, soft, vector, size, settled, factor } = state;
  let best: number = -1;
  let still: number = 0;
  while (state.changes < state.limit) {
    const { active, multipliers } = state;
    const singular: Float64Array | null = factor.singularDirection();
    if (singular) {
      if (side[active[singular.length - 1]!]! < 0)
        for (let position: number = 0; position < singular.length; ++position)
          singular[position] = -singular[position]!;
      if (!releaseRow(state, singular, true)) return "none";
      continue;
    }

    const bounds: Float64Array = Float64Array.from(
      active,
      (row: number): number => -(side[row]! < 0 ? least[row]! : most[row]!),
    );
    const wanted: Float64Array = factor.solve(bounds, bounds)!;
    if (releaseRow(state, wanted, false)) continue;

    vector.fill(0, settled);
    let distance: number = 0;
    for (let position: number = 0; position < active.length; ++position) {
      const row: Float64Array = rows[active[position]!]!;
      const multiplier: number = wanted[position]!;
      multipliers[position] = multiplier;
      for (let column: number = settled; column < size; ++column)
        vector[column] = vector[column]! - row[column]! * multiplier;
      if (soft[active[position]!])
        distance += RANKED_LIMITS.softness * multiplier * multiplier;
    }
    for (let column: number = settled; column < size; ++column)
      distance += vector[column]! * vector[column]!;

    let worst: number = -RANKED_LIMITS.violation;
    let entering: number = -1;
    let edge: number = 0;
    for (let row: number = 0; row < end; ++row) {
      if (status[row] !== 0) continue;
      const entries: Float64Array = rows[row]!;
      let value: number = 0;
      for (let column: number = settled; column < size; ++column)
        value += entries[column]! * vector[column]!;
      if (most[row]! - value < worst) {
        worst = most[row]! - value;
        entering = row;
        edge = 1;
      } else if (value - least[row]! < worst) {
        worst = value - least[row]!;
        entering = row;
        edge = -1;
      }
    }
    if (entering < 0) return "met";
    if (distance - best < RANKED_LIMITS.progress) {
      if (++still > RANKED_LIMITS.still) return "rounds";
    } else {
      best = distance;
      still = 0;
    }
    side[entering] = edge;
    enterRow(state, entering, 0);
    ++state.changes;
  }
  return "rounds";
}

import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { enterRow } from "./enterRow";
import { releaseRow } from "./releaseRow";

/**
 * Find the shortest vector that keeps the first `end` rows in their bounds.
 *
 * It starts from the rows that are at a bound already. A row that may be missed
 * gives way in the measure of its softness. Untouched single-column rows are evaluated
 * directly from `diagCol` / `diagVal` without allocating dense storage.
 *
 * @returns `"met"`, `"none"` when the rows contradict each other, or `"rounds"`
 * when the changes are used up or bring no progress.
 * @reference [DAQP](https://github.com/darnstrom/daqp): dual active-set least-distance programming step.
 */
export function leastDistance(
  state: IRankedState,
  end: number,
  softness: number = RANKED_LIMITS.softness,
): "met" | "none" | "rounds" {
  const {
    rows,
    diagCol,
    diagVal,
    rowFirst,
    rowLast,
    boundsScratch,
    least,
    most,
    status,
    side,
    soft,
    vector,
    size,
    settled,
    factor,
    work,
  } = state;
  let best: number = -1;
  let still: number = 0;
  while (state.changes < state.limit) {
    work?.debit("operations");
    const { active, multipliers } = state;
    const singular: Float64Array | null = factor.singularDirection();
    if (singular) {
      if (side[active[singular.length - 1]!]! < 0)
        for (let position: number = 0; position < singular.length; ++position)
          singular[position] = -singular[position]!;
      if (!releaseRow(state, singular, true)) return "none";
      continue;
    }

    const nActive: number = active.length;
    const bounds: Float64Array = boundsScratch.subarray(0, nActive);
    for (let position: number = 0; position < nActive; ++position) {
      const row: number = active[position]!;
      bounds[position] = -(side[row]! < 0 ? least[row]! : most[row]!);
    }
    const wanted: Float64Array = factor.solve(bounds, bounds)!;
    if (releaseRow(state, wanted, false)) continue;

    vector.fill(0, settled);
    let distance: number = 0;
    for (let position: number = 0; position < nActive; ++position) {
      const rowIdx: number = active[position]!;
      const row: Float64Array = rows[rowIdx]!;
      const multiplier: number = wanted[position]!;
      multipliers[position] = multiplier;
      const lo: number = Math.max(settled, rowFirst[rowIdx]!);
      const hi: number = rowLast[rowIdx]!;
      if (work && hi >= lo) {
        const count = hi - lo + 1;
        work.debit("operations", count);
        // Read the row and vector, then write the updated vector.
        work.debit("traversed", count * 3 * Float64Array.BYTES_PER_ELEMENT);
      }
      if (lo === hi) {
        vector[lo] = vector[lo]! - row[lo]! * multiplier;
      } else {
        for (let column: number = lo; column <= hi; ++column)
          vector[column] = vector[column]! - row[column]! * multiplier;
      }
      if (soft[rowIdx]) distance += softness * multiplier * multiplier;
    }
    if (work && size > settled) {
      work.debit("operations", size - settled);
      work.debit("traversed", (size - settled) * Float64Array.BYTES_PER_ELEMENT);
    }
    for (let column: number = settled; column < size; ++column)
      distance += vector[column]! * vector[column]!;

    let worst: number = -RANKED_LIMITS.violation;
    let entering: number = -1;
    let edge: number = 0;
    for (let row: number = 0; row < end; ++row) {
      if (status[row] !== 0) continue;
      const entries: Float64Array | null = rows[row]!;
      let value: number = 0;
      if (entries === null) {
        const col: number = diagCol[row]!;
        if (col >= settled) {
          if (work) measure(1);
          value = diagVal[row]! * vector[col]!;
        }
      } else {
        const lo: number = Math.max(settled, rowFirst[row]!);
        const hi: number = rowLast[row]!;
        if (work && hi >= lo) measure(hi - lo + 1);
        if (lo === hi) {
          value = entries[lo]! * vector[lo]!;
        } else {
          for (let column: number = lo; column <= hi; ++column)
            value += entries[column]! * vector[column]!;
        }
      }
      const upperGap: number = most[row]! - value;
      if (upperGap < worst) {
        worst = upperGap;
        entering = row;
        edge = 1;
      } else {
        const lowerGap: number = value - least[row]!;
        if (lowerGap < worst) {
          worst = lowerGap;
          entering = row;
          edge = -1;
        }
      }
    }
    if (entering < 0) return "met";
    if (distance - best < state.progress) {
      if (++still > RANKED_LIMITS.still) return "rounds";
    } else {
      best = distance;
      still = 0;
    }
    side[entering] = edge;
    enterRow(state, entering, 0, softness);
    ++state.changes;
  }
  return "rounds";

  /** Read only the entries in the unsettled interval, or the single implicit diagonal. */
  function measure(count: number): void {
    work!.debit("operations", count);
    work!.debit("traversed", count * 2 * Float64Array.BYTES_PER_ELEMENT);
  }
}

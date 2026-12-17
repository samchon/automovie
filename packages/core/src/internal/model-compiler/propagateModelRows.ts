import type { IModelRange } from "./IModelRange";
import type { IModelRow } from "./IModelRow";
import { MODEL_ROW_FEASIBILITY } from "./MODEL_ROW_FEASIBILITY";
import { narrowModelRange } from "./narrowModelRange";

/**
 * Narrow every range by every row until no bound moves far enough to matter.
 *
 * A bound counts when it moves by more than a thousand feasibility tolerances
 * and by at least 0.3 of the range, as `HighsDomain::adjustedUb` accepts one
 * (`highs/mip/HighsDomain.cpp`).
 *
 * @returns The first row that leaves a dimension no value, or `null`.
 */
export function propagateModelRows(
  rows: readonly IModelRow[],
  ranges: Map<string, IModelRange>,
): IModelRow | null {
  let moved: boolean = rows.length !== 0;
  while (moved) {
    moved = false;
    for (const row of rows)
      for (const [index, [name]] of row.terms.entries()) {
        const before: IModelRange = ranges.get(name)!;
        const after: IModelRange = narrowModelRange(row, index, ranges);
        if (after.lower > after.upper + MODEL_ROW_FEASIBILITY) return row;
        const width: number = before.upper - before.lower;
        const lower: boolean = counts(after.lower - before.lower, width);
        const upper: boolean = counts(before.upper - after.upper, width);
        if (!lower && !upper) continue;
        ranges.set(name, {
          lower: lower ? after.lower : before.lower,
          upper: upper ? after.upper : before.upper,
          whole: before.whole,
        });
        moved = true;
      }
  }
  return null;
}

function counts(gain: number, width: number): boolean {
  return gain > 1000 * MODEL_ROW_FEASIBILITY && gain >= 0.3 * width;
}

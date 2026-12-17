import type { IModelRange } from "./IModelRange";
import type { IModelRow } from "./IModelRow";
import { MODEL_ROW_FEASIBILITY } from "./MODEL_ROW_FEASIBILITY";

/**
 * The range one row leaves a dimension while its other dimensions stay inside
 * theirs.
 *
 * Follows `HighsDomain::propagateRowUpper` and `propagateRowLower` with the
 * whole-number rounding of `adjustedUb` and `adjustedLb`
 * (`highs/mip/HighsDomain.cpp`).
 *
 * @param index The dimension's place in the row.
 */
export function narrowModelRange(
  row: IModelRow,
  index: number,
  ranges: ReadonlyMap<string, IModelRange>,
): IModelRange {
  let least: number = 0;
  let most: number = 0;
  for (const [k, [name, coefficient]] of row.terms.entries()) {
    if (k === index) continue;
    const other: IModelRange = ranges.get(name)!;
    least += coefficient * (coefficient > 0 ? other.lower : other.upper);
    most += coefficient * (coefficient > 0 ? other.upper : other.lower);
  }
  const [name, coefficient] = row.terms[index]!;
  const own: IModelRange = ranges.get(name)!;
  const a: number = (row.maximum - least) / coefficient;
  const b: number = (row.minimum - most) / coefficient;
  let lower: number = coefficient > 0 ? b : a;
  let upper: number = coefficient > 0 ? a : b;
  if (own.whole) {
    lower = Math.ceil(lower - MODEL_ROW_FEASIBILITY);
    upper = Math.floor(upper + MODEL_ROW_FEASIBILITY);
  }
  return {
    lower: Math.max(own.lower, lower),
    upper: Math.min(own.upper, upper),
    whole: own.whole,
  };
}

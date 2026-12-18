import type { IModelInequality } from "./IModelInequality";
import { combineModelInequalities } from "./combineModelInequalities";
import { removeRedundantInequalities } from "./removeRedundantInequalities";

/**
 * Remove one dimension from a system of rows. Whatever meets the result leaves
 * the removed dimension a value.
 *
 * Follows `IntegerRelation::fourierMotzkinEliminate` (LLVM `7d9aa87dfa`,
 * `mlir/lib/Analysis/Presburger/IntegerRelation.cpp`): an equality with the
 * dimension substitutes it; otherwise every lower bound is paired with every
 * upper bound, and redundant rows leave. Dimensions are real here, so dividing
 * by the coefficient takes the place of the integer multiple.
 */
export function eliminateModelDimension(
  system: readonly IModelInequality[],
  name: string,
): IModelInequality[] {
  const result: IModelInequality[] = [];
  const pivot: IModelInequality | undefined = system.find(
    (row: IModelInequality): boolean => row.equality && row.terms.has(name),
  );
  if (pivot !== undefined) {
    for (const row of system) {
      if (row === pivot) continue;
      const coefficient: number | undefined = row.terms.get(name);
      result.push(
        coefficient === undefined
          ? row
          : combineModelInequalities(
              row,
              pivot,
              -coefficient / pivot.terms.get(name)!,
              name,
            ),
      );
    }
    return removeRedundantInequalities(result);
  }
  const lower: IModelInequality[] = [];
  const upper: IModelInequality[] = [];
  for (const row of system) {
    const coefficient: number = row.terms.get(name) ?? 0;
    (coefficient === 0 ? result : coefficient > 0 ? lower : upper).push(row);
  }
  for (const above of upper)
    for (const below of lower)
      result.push(
        combineModelInequalities(
          above,
          below,
          -above.terms.get(name)! / below.terms.get(name)!,
          name,
        ),
      );
  return removeRedundantInequalities(result);
}

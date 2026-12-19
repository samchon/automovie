import type { IModelInequality } from "./IModelInequality";
import { ModelTable } from "./ModelTable";
import { hashModelValue } from "./hashModelValue";

/**
 * Remove inequalities that always hold, and all but the tightest of those that
 * differ only in their constant.
 *
 * Follows `IntegerRelation::removeTrivialRedundancy` (LLVM `7d9aa87dfa`,
 * `mlir/lib/Analysis/Presburger/IntegerRelation.cpp`). Dividing a row by its
 * largest coefficient takes the place of the division by the greatest common
 * divisor.
 */
export function removeRedundantInequalities(
  system: readonly IModelInequality[],
): IModelInequality[] {
  const tightest: ModelTable<{ slot: number; constant: number }> =
    new ModelTable();
  const result: IModelInequality[] = [];
  for (const row of system) {
    if (row.equality) {
      result.push(row);
      continue;
    }
    if (row.terms.size === 0 && row.constant >= 0) continue;
    let scale: number = 0;
    for (const coefficient of row.terms.values())
      scale = Math.max(scale, Math.abs(coefficient));
    if (scale === 0) scale = 1;
    // The dense row MLIR keys holds zero for an absent variable, so a zero
    // coefficient states nothing here either.
    const key: Array<[string, number]> = [...row.terms]
      .filter(([, value]: [string, number]): boolean => value !== 0)
      .map(([name, value]: [string, number]): [string, number] => [
        name,
        value / scale,
      ])
      .sort(([a]: [string, number], [b]: [string, number]): number =>
        a < b ? -1 : a > b ? 1 : 0,
      );
    const constant: number = row.constant / scale;
    const hash: number = hashModelValue(key);
    const known: { slot: number; constant: number } | undefined =
      tightest.find(key, hash)?.value;
    if (known === undefined) {
      tightest.add(key, hash, { slot: result.length, constant });
      result.push(row);
    } else if (constant < known.constant) {
      known.constant = constant;
      result[known.slot] = row;
    }
  }
  return result;
}

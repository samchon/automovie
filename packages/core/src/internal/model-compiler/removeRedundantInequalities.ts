import type { IModelInequality } from "./IModelInequality";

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
  const tightest: Map<string, { slot: number; constant: number }> = new Map();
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
    const key: string = [...row.terms]
      .map(([name, value]: [string, number]): string =>
        JSON.stringify([name, value / scale]),
      )
      .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0))
      .join();
    const constant: number = row.constant / scale;
    const known: { slot: number; constant: number } | undefined =
      tightest.get(key);
    if (known === undefined) {
      tightest.set(key, { slot: result.length, constant });
      result.push(row);
    } else if (constant < known.constant) {
      known.constant = constant;
      result[known.slot] = row;
    }
  }
  return result;
}

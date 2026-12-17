import type { IModelInequality } from "./IModelInequality";

/**
 * Remove one dimension from a system of inequalities. Whatever meets the result
 * leaves the removed dimension a value.
 *
 * Every lower bound is paired with every upper bound, as
 * `IntegerRelation::fourierMotzkinEliminate` does (LLVM `7d9aa87dfa`,
 * `mlir/lib/Analysis/Presburger/IntegerRelation.cpp`). Dimensions are real
 * here, so dividing by the coefficient takes the place of the integer multiple.
 */
export function eliminateModelDimension(
  system: readonly IModelInequality[],
  name: string,
): IModelInequality[] {
  const lower: IModelInequality[] = [];
  const upper: IModelInequality[] = [];
  const result: IModelInequality[] = [];
  for (const row of system) {
    const coefficient: number = row.terms.get(name) ?? 0;
    (coefficient === 0 ? result : coefficient > 0 ? lower : upper).push(row);
  }
  for (const above of upper)
    for (const below of lower) {
      const a: number = -1 / above.terms.get(name)!;
      const b: number = 1 / below.terms.get(name)!;
      const terms: Map<string, number> = new Map();
      for (const [other, coefficient] of above.terms)
        if (other !== name) terms.set(other, a * coefficient);
      for (const [other, coefficient] of below.terms) {
        if (other === name) continue;
        const sum: number = (terms.get(other) ?? 0) + b * coefficient;
        if (sum === 0) terms.delete(other);
        else terms.set(other, sum);
      }
      result.push({
        terms,
        constant: a * above.constant + b * below.constant,
        rows: new Set([...above.rows, ...below.rows]),
      });
    }
  return result;
}

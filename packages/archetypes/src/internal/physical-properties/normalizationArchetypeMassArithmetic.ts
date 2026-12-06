import type { IArchetypeMassArithmeticNormalizationResult } from "./IArchetypeMassArithmeticNormalizationResult";

/**
 * Normalize nonnegative weights before their total can overflow.
 *
 * @param weights Finite nonnegative relative weights, at least one positive.
 * @returns Maximum weight scale and the dimensionless sum of weights/scale.
 * @throws {Error} For invalid or all-zero weights.
 */
export function normalizationArchetypeMassArithmetic(
  weights: readonly number[],
): IArchetypeMassArithmeticNormalizationResult {
  let scale: number = 0;
  for (const weight of weights) {
    if (weight < 0) throw new Error("Mass weights must be nonnegative");
    scale = Math.max(scale, weight);
  }
  if (scale <= 0)
    throw new Error(
      "Mass properties need a positive solid volume or mass share",
    );
  let total: number = 0;
  for (const weight of weights) total += weight / scale;
  return { scale, total };
}

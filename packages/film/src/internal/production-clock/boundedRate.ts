import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

/**
 * Find the best rational approximation to `numerator / denominator` whose
 * numerator and denominator both stay within `[0, limit]`, using continued-
 * fraction convergents and the admissible semiconvergent at the bound.
 *
 * @reference [Khinchin, "Continued Fractions"](https://archive.org/details/continuedfractio00khin):
 *   best rational approximation by convergents and semiconvergents under bounded terms
 */
export function boundedRate(
  numerator: bigint,
  denominator: bigint,
  limit: bigint,
): IAutoMovieProductionFrameRate {
  let previousNumerator: bigint = 0n;
  let previousDenominator: bigint = 1n;
  let currentNumerator: bigint = 1n;
  let currentDenominator: bigint = 0n;
  while (denominator !== 0n) {
    const quotient: bigint = numerator / denominator;
    const nextNumerator: bigint =
      quotient * currentNumerator + previousNumerator;
    const nextDenominator: bigint =
      quotient * currentDenominator + previousDenominator;
    if (nextNumerator > limit || nextDenominator > limit) {
      let size: bigint =
        currentNumerator === 0n
          ? quotient
          : (limit - previousNumerator) / currentNumerator;
      if (currentDenominator !== 0n) {
        const sizeByDenominator: bigint =
          (limit - previousDenominator) / currentDenominator;
        if (sizeByDenominator < size) size = sizeByDenominator;
      }
      if (
        denominator * (2n * size * currentDenominator + previousDenominator) >
        numerator * currentDenominator
      ) {
        currentNumerator = size * currentNumerator + previousNumerator;
        currentDenominator = size * currentDenominator + previousDenominator;
      }
      break;
    }
    previousNumerator = currentNumerator;
    previousDenominator = currentDenominator;
    currentNumerator = nextNumerator;
    currentDenominator = nextDenominator;
    [numerator, denominator] = [denominator, numerator % denominator];
  }
  return {
    numerator: Number(currentNumerator),
    denominator: Number(currentDenominator),
  };
}

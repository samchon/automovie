import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { greatestCommonDivisor } from "./greatestCommonDivisor";

/**
 * Reduce a frame rate in frames per second to its exact integer ratio.
 *
 * Scalars represent whole frame rates. A nonpositive scalar or term throws.
 */
export function canonicalProductionFrameRate(
  input: number | IAutoMovieProductionFrameRate,
): IAutoMovieProductionFrameRate {
  if (typeof input === "number") {
    if (input <= 0)
      throw new Error(
        `A scalar production frame rate must be a positive integer, but was ${input}. Supply an exact numerator and denominator for a fractional rate.`,
      );
    return { numerator: input, denominator: 1 };
  }
  if (input.numerator <= 0 || input.denominator <= 0)
    throw new Error(
      `Production frame rate ${input.numerator}/${input.denominator} must use positive integer terms.`,
    );
  const divisor: number = greatestCommonDivisor(
    input.numerator,
    input.denominator,
  );
  return {
    numerator: input.numerator / divisor,
    denominator: input.denominator / divisor,
  };
}

import type { IAutoMovieModelLimit } from "@automovie/interface";

/** Require a whole count without a unit, including both stated bounds. */
export function declareDrawLimitCount<Dimension extends string>(
  least: number,
  reason: string,
  most?: number,
): IAutoMovieModelLimit<Dimension> {
  return {
    required: true,
    minimum: least,
    maximum: most !== undefined ? most : null,
    whole: true,
    unit: "",
    source: reason,
  };
}

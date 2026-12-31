import type { IAutoMovieModelLimit } from "@automovie/interface";

/** Require an angle in degrees, including both ends of its range. */
export function declareDrawLimitAngle<Dimension extends string>(
  minimum: number,
  maximum: number,
  reason: string,
): IAutoMovieModelLimit<Dimension> {
  return {
    required: true,
    minimum,
    maximum,
    unit: "degrees",
    source: reason,
  };
}

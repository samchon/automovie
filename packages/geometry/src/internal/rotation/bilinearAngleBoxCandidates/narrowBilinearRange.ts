import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * Keep a one-degree margin from a half-turn and bound all lift intermediates.
 */
export function narrowBilinearRange(range: IAutoMovieAngleRange): boolean {
  return (
    Math.abs(range.min) <= 1024 &&
    Math.abs(range.max) <= 1024 &&
    range.max - range.min <= 179
  );
}

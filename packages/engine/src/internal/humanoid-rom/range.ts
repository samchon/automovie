import type { IAutoMovieAngleRange } from "@automovie/interface";

/* Keep anatomical interval endpoints in their authored order. */
export function range(min: number, max: number): IAutoMovieAngleRange {
  return {
    min,
    max,
  };
}

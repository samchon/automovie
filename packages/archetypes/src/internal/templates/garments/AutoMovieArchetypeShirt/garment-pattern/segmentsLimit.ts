import type { IAutoMovieGarmentLimit } from "@automovie/interface";

/** The straight pieces with which each curve of a garment is drawn. */
export function segmentsLimit(segments: number): IAutoMovieGarmentLimit {
  return {
    path: "segments",
    value: segments,
    minimum: 2,
    whole: true,
    maximum: 4096,
    reason: "straight pieces are a whole number from 2 to 4096",
  };
}

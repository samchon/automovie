import type { IAutoMovieGarmentLimit } from "@automovie/interface";

/** Refuse a zipper without teeth. */
export function zipLimit(stations: readonly number[]): IAutoMovieGarmentLimit {
  return {
    path: "stations",
    value: stations.length,
    minimum: 1,
    reason: "a zipper has teeth",
  };
}

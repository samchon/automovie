import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

/** The limit that reports a zipper without teeth. */
export function zipLimit(
  stations: readonly IAutoMovieGarmentDeclaration.Formula[],
): IAutoMovieGarmentLimit {
  return {
    path: "stations",
    value: stations.length,
    minimum: 1,
    reason: "a zipper has teeth",
  };
}

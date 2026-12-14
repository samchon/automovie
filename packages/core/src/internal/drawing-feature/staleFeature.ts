import type { IAutoMovieDrawingFeatureResolution } from "@automovie/interface";

/*
 * A stale resolution carrying its reason and the current feature count.
 */
export function staleFeature(
  reason: string,
  count: number = 0,
): IAutoMovieDrawingFeatureResolution {
  return {
    status: "stale",
    point: null,
    direction: null,
    count,
    reason,
  };
}

import type {
  IAutoMovieDrawingFeature,
  IAutoMovieDrawingFeatureResolution,
} from "@automovie/interface";

import { staleFeature } from "./staleFeature";

/*
 * A stale result when the count changed or the index is out of range.
 */
export function checkFeatureCount(
  feature: IAutoMovieDrawingFeature,
  features: readonly unknown[],
  element: string,
  label: string,
): IAutoMovieDrawingFeatureResolution | null {
  const count: number = features.length;
  if (feature.count !== null && feature.count !== count)
    return staleFeature(
      `element "${element}" now has ${count} ${label} features, but the target was authored against ${feature.count}`,
      count,
    );
  // A fractional, negative or past-the-end index names no feature.
  if (features[feature.index] === undefined)
    return staleFeature(
      `element "${element}" ${label} index ${feature.index} is outside its ${count} ${label} features`,
      count,
    );
  return null;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStagedFeature } from "../staged/IStagedFeature";
import { stagedFeature } from "../staged/stagedFeature";
import type { ICameraSample } from "./ICameraSample";

/** World point of a feature that the shot names. Null when the sample does not hold it. */
export function framePoint(
  { staged, features }: ICameraSample,
  key: object,
): IAutoMovieVector3 | null {
  const feature: IStagedFeature | undefined = features.get(key);
  return feature ? (stagedFeature(staged, feature)?.position ?? null) : null;
}

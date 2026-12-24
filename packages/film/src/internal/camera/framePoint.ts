import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStagedFeature } from "../staged/IStagedFeature";
import { stagedFeature } from "../staged/stagedFeature";
import type { ICameraSample } from "./ICameraSample";
import type { frameInputs } from "./frameInputs";
import { locateFrame } from "./locateFrame";

/** World point of a feature that the shot names. Null when the sample does not hold it. */
export function framePoint(
  inputs: ReturnType<typeof frameInputs>,
  sample: ICameraSample,
  key: object,
): IAutoMovieVector3 | null {
  if ("staged" in sample) {
    const feature: IStagedFeature | undefined = sample.features.get(key);
    return feature
      ? (stagedFeature(sample.staged, feature)?.position ?? null)
      : null;
  }
  const selected: ReturnType<typeof inputs.points.get> = inputs.points.get(key);
  return selected ? locateFrame(sample, selected.frame, selected.offset) : null;
}

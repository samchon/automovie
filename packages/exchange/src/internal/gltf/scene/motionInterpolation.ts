import type { IAutoMovieTrack } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";

/**
 * Resolve the glTF sampler interpolation and its specified default, which also
 * stands for a name that the format does not define.
 */
export function motionInterpolation(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieTrack["interpolation"] {
  if (value === undefined || value === "LINEAR") return "linear";
  if (value === "STEP") return "step";
  if (value === "CUBICSPLINE") return "cubicspline";
  findings.push({
    path,
    reason: `${JSON.stringify(value)} is not LINEAR, STEP or CUBICSPLINE. The keys were read as linear.`,
  });
  return "linear";
}

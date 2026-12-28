import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { followClipLeaders } from "./followClipLeaders";
import { joinClipNumbers } from "./joinClipNumbers";
import { prepareClipInterpolation } from "./prepareClipInterpolation";
import { prepareClipRoot } from "./prepareClipRoot";

/**
 * The rig at `at` seconds behind one key on the cubics to the next one.
 *
 * @param led The followers of the rig, as `orderClipLeaders` lists them.
 */
export function joinClipPoses(
  rig: IAutoMovieResolvedRig,
  led: readonly ILedCoordinate[],
  from: IClipPose,
  fromRate: IClipPoseRate,
  to: IClipPose,
  toRate: IClipPoseRate,
  seconds: number,
  at: number,
  selected?: { readonly indices: readonly number[]; readonly values: Float64Array },
  root = prepareClipRoot(from, fromRate, to, toRate),
): IClipPose {
  const read = prepareClipInterpolation(seconds, at);
  const values: Float64Array = joinClipNumbers(
    from.values,
    fromRate.values,
    to.values,
    toRate.values,
    seconds,
    at,
    selected,
    read,
  );
  followClipLeaders(rig, led, values);
  return { root: root(read), values };
}

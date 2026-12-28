import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { followClipLeaders } from "./followClipLeaders";
import { joinClipNumbers } from "./joinClipNumbers";
import { joinClipTurns } from "./joinClipTurns";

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
): IClipPose {
  const place: Float64Array = joinClipNumbers(
    from.root.subarray(0, 3),
    fromRate.travel,
    to.root.subarray(0, 3),
    toRate.incomingTravel ?? toRate.travel,
    seconds,
    at,
  );
  const turn: IAutoMovieQuaternion = joinClipTurns(
    quaternionAt(from.root, 3),
    vectorAt(fromRate.turning, 0),
    quaternionAt(to.root, 3),
    vectorAt(toRate.turning, 0),
    seconds,
    at,
  );
  const values: Float64Array = joinClipNumbers(
    from.values,
    fromRate.values,
    to.values,
    toRate.values,
    seconds,
    at,
    selected,
  );
  followClipLeaders(rig, led, values);
  return {
    root: Float64Array.of(...place, turn.x, turn.y, turn.z, turn.w),
    values,
  };
}

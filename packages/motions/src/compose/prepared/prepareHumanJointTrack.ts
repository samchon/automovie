import type { IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";

import type { IHumanJointTrackKeys } from "../../internal/prepared-tracks/IHumanJointTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "../../internal/prepared-tracks/prepareHumanTrackBase";

/*
 * A joint's clinical angles as a joint track, from their keys: `x` flexion,
 * `y` abduction, `z` twist, degrees.
 */
export function prepareHumanJointTrack(
  keys: IHumanJointTrackKeys,
): IAutoMovieMotionHumanPreparedJoint {
  return {
    type: "joint",
    ...prepareHumanTrackBase(keys),
    bone: keys.bone,
    angles: prepareHumanCurve({ type: "vector", keys: keys.angles }),
    blend: keys.blend,
  };
}

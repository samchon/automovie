import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import { findPreparedJoint } from "../../perform/internal/findPreparedJoint";
import type { IHumanGoalKey } from "./IHumanGoalKey";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";

/*
 * One bone's angles at key postures, as they are displayed, as a joint track.
 */
export function prepareHumanGoalJoint(
  bone: AutoMovieHumanoidBone,
  keys: readonly IHumanGoalKey[],
  poses: readonly IAutoMoviePose[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack {
  return prepareHumanJointTrack({
    from,
    to,
    bone,
    blend: "replace",
    angles: keys.map(
      (
        key: IHumanGoalKey,
        i: number,
      ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
        const joint: IAutoMovieJointPose = findPreparedJoint(poses[i]!, bone);
        return {
          type: key.type,
          time: key.time,
          value: {
            x: joint.flexion ?? 0,
            y: joint.abduction ?? 0,
            z: joint.twist ?? 0,
          },
        };
      },
    ),
  });
}

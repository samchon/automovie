import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareFindPreparedJoint } from "../../perform/internal/findPreparedJoint";
import type { IHumanGoalKey } from "./IHumanGoalKey";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";

/*
 * One bone's angles at key postures, as they are displayed, as a joint track.
 */
export function prepareHumanGoalJoint(
  bone: AutoMovieHumanoidBone,
  keys: readonly IHumanGoalKey.IShown[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack {
  const find: (pose: IAutoMoviePose) => IAutoMovieJointPose =
    prepareFindPreparedJoint(bone);
  return prepareHumanJointTrack({
    from: start,
    to: end,
    bone,
    blend: "replace",
    angles: keys.map(
      ({
        type,
        time,
        pose,
      }: IHumanGoalKey.IShown): AutoMovieEngineMotionKeyCurve.IVectorKey => {
        const joint: IAutoMovieJointPose = find(pose);
        return {
          type,
          time,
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

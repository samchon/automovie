import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareFindPreparedJoint } from "../prepared-track-sampling/prepareFindPreparedJoint";
import type { IHumanShownGoalKey } from "../prepared-tracks/IHumanShownGoalKey";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";

/**
 * One bone's angles at key postures, as they are displayed, as a joint track.
 */
export function prepareHumanGoalJoint(
  bone: AutoMovieHumanoidBone,
  keys: readonly IHumanShownGoalKey[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack {
  const find: (pose: IAutoMoviePose) => IAutoMovieJointPose =
    prepareFindPreparedJoint(bone);
  return prepareHumanJointTrack({
    start,
    end,
    bone,
    blend: "replace",
    angles: keys.map(
      ({
        type,
        time,
        pose,
      }: IHumanShownGoalKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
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

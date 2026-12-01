import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { ExerciseKey } from "./ExerciseKey";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * Own actual key-to-frame observations within one synchronous workout geometry
 * search. A key's posed representation has no limb/digit/rotation goals, but
 * arbitrary key producers may change clinical joints at every trial, so every
 * actual key retains ordinary complete canonical admission.
 * Parameter body: The unchanged canonical body of this pitch or roll search.
 * Parameter requested: Fixed output bone demand; omission preserves the complete
 * map.
 * Returns: A current authored-key reader yielding a fresh raw view with
 * borrowed key joint tuples and a fresh actual bone map; release the reader
 * when this search returns or throws.
 */
export function prepareWorkoutKeyFrames(
  body: IAutoMovieMotionHumanBody,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
): (
  key: IAutoMovieMotionHumanExerciseKey.IKey,
) => IPrepareWorkoutKeyFramesResult {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const projection: IAutoMovieMotionHumanPosture.Projection =
    body.projection;
  const frames: IHumanPoseBones | undefined =
    requested === undefined ? undefined : preparePoseBones(body, requested);
  return (
    key: IAutoMovieMotionHumanExerciseKey.IKey,
  ): IPrepareWorkoutKeyFramesResult2 => {
    const posture: IAutoMovieMotionHumanPosture = ExerciseKey.posed(key, 0);
    const pose: IAutoMoviePose = resolveHumanPosture(body, posture, undefined, undefined, resolution).pose;
    return {
      posture,
      bones:
        frames === undefined
          ? poseBones(body, pose, resolution())
          : frames(pose, resolution()),
    };
  };
}

/*
 * The record of `IPrepareWorkoutKeyFramesResult2`'s site.
 */
type IPrepareWorkoutKeyFramesResult2 = {
  posture: IAutoMovieMotionHumanPosture;
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
};

/*
 * The record of `IPrepareWorkoutKeyFramesResult`'s site.
 */
type IPrepareWorkoutKeyFramesResult = {
  posture: IAutoMovieMotionHumanPosture;
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
};

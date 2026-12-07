import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieEngineMotionChainTwist } from "../../motion/AutoMovieEngineMotionChainTwist";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { ISplit } from "./ISplit";
import { prepareSplitPose } from "./prepareSplitPose";

/**
 * Prepare a chain's bounded distal twist split.
 */
export function chainTwistPrepareSplit(
  props: AutoMovieEngineMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: (IAutoMoviePreparedChainPlant) | undefined,
  rig: (AutoMovieEngineMotionKinematics.IHingedChainFitRig) | undefined,
): (
  pose: IAutoMoviePose,
  rotation: IAutoMovieQuaternion,
  near?: IAutoMovieFitChainToTargetProps["near"],
) => IAutoMoviePose {
  const split: ISplit = prepareSplitPose(props, axes, prepared, rig, false);
  return (
    pose: IAutoMoviePose,
    rotation: IAutoMovieQuaternion,
    near?: IAutoMovieFitChainToTargetProps["near"],
  ): IAutoMoviePose => split(pose, rotation, near).pose;
}

import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieCoreMotionChainTwist } from "../../motion/evaluation/AutoMovieCoreMotionChainTwist";
import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import type { ISplit } from "./ISplit";
import { prepareSplitPose } from "./prepareSplitPose";

/**
 * Prepare a chain's bounded distal twist split.
 */
export function chainTwistPrepareSplit(
  props: AutoMovieCoreMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: (IAutoMoviePreparedChainPlant) | undefined,
  rig: (AutoMovieCoreMotionKinematics.IHingedChainFitRig) | undefined,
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

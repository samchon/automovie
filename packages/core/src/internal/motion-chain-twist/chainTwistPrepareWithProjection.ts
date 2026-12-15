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
import { prepareSplitPose } from "./prepareSplitPose";

/**
 * Prepare the split with the winning effector projection.
 */
export function chainTwistPrepareWithProjection(
  props: AutoMovieCoreMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: (IAutoMoviePreparedChainPlant) | undefined,
  rig: (AutoMovieCoreMotionKinematics.IHingedChainFitRig) | undefined,
): (
  pose: IAutoMoviePose,
  rotation: IAutoMovieQuaternion,
  near?: IAutoMovieFitChainToTargetProps["near"],
) => AutoMovieCoreMotionChainTwist.IResult {
  return prepareSplitPose(props, axes, prepared, rig, true);
}

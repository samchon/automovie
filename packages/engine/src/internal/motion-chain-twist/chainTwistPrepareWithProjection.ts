import type { AutoMovieHumanoidBone, IAutoMovieJointAxes, IAutoMoviePreparedChainPlant, IAutoMoviePose, IAutoMovieQuaternion, IAutoMovieFitChainToTargetProps } from "@automovie/interface";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";

import type { AutoMovieEngineMotionChainTwist } from "../../motion/AutoMovieEngineMotionChainTwist";
import { prepareSplitPose } from "./prepareSplitPose";

/**
 * Prepare the split with the winning effector projection.
 */
export function chainTwistPrepareWithProjection(
  props: AutoMovieEngineMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: (IAutoMoviePreparedChainPlant) | undefined,
  rig: (AutoMovieEngineMotionKinematics.IHingedChainFitRig) | undefined,
): (
  pose: IAutoMoviePose,
  rotation: IAutoMovieQuaternion,
  near?: IAutoMovieFitChainToTargetProps["near"],
) => AutoMovieEngineMotionChainTwist.IResult {
  return prepareSplitPose(props, axes, prepared, rig, true);
}

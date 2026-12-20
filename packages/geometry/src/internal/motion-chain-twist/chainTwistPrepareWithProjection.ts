import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionChainTwist } from "../../motion/chain/AutoMovieGeometryMotionChainTwist";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { prepareSplitPose } from "./prepareSplitPose";

/**
 * Prepare the split with the winning effector projection.
 */
export function chainTwistPrepareWithProjection(
  props: AutoMovieGeometryMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: (IAutoMoviePreparedChainPlant) | undefined,
  rig: (AutoMovieGeometryMotionKinematics.IHingedChainFitRig) | undefined,
): (
  pose: IAutoMoviePose,
  rotation: IAutoMovieQuaternion,
  near?: IAutoMovieFitChainToTargetProps["near"],
) => AutoMovieGeometryMotionChainTwist.IResult {
  return prepareSplitPose(props, axes, prepared, rig, true);
}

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
import type { ISplit } from "./ISplit";
import { prepareSplitPose } from "./prepareSplitPose";

/**
 * Prepare a chain's bounded distal twist split.
 */
export function chainTwistPrepareSplit(
  props: AutoMovieGeometryMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: (IAutoMoviePreparedChainPlant) | undefined,
  rig: (AutoMovieGeometryMotionKinematics.IHingedChainFitRig) | undefined,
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

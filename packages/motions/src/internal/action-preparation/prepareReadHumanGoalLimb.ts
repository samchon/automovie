import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../prepared-track-sampling/IPreparedLimbGoal";
import { prepareReadPosedLimb } from "../prepared-track-sampling/prepareReadPosedLimb";
import { prepareFrameHumanBone } from "./prepareFrameHumanBone";

/**
 * The frame a displayed pose holds a limb's end in, in the world or in a bone's
 * frame, with its swivel and twist.
 */
export function prepareReadHumanGoalLimb(
  { body }: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  on: AutoMovieHumanoidBone | undefined,
): (pose: IAutoMoviePose) => IPreparedLimbGoal {
  const read: (
    parent: IAutoMovieRigidTransform,
    pose: IAutoMoviePose,
  ) => IPreparedLimbGoal = prepareReadPosedLimb(body, limb);
  const parent: (
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ) => IAutoMovieRigidTransform = prepareFrameHumanBone(
    body,
    body.chains[limb]!.parent!,
  );
  if (on === undefined)
    return (pose: IAutoMoviePose): IPreparedLimbGoal =>
      read(parent(body.poseResolution.read(pose)), pose);
  const carrier: (
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ) => IAutoMovieRigidTransform = prepareFrameHumanBone(body, on);
  return (pose: IAutoMoviePose): IPreparedLimbGoal => {
    const bones: IAutoMovieSkeletonPoseResolution.IReading =
      body.poseResolution.read(pose);
    const goal: IPreparedLimbGoal = read(parent(bones), pose);
    return {
      ...goal,
      ...AutoMovieEngineRigidTransform.prepareRelative(carrier(bones))(goal),
    };
  };
}

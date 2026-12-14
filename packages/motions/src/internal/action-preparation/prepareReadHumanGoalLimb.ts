import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../prepared-track-sampling/IPreparedLimbGoal";
import { prepareReadPosedLimb } from "../prepared-track-sampling/prepareReadPosedLimb";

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
  const parent: AutoMovieHumanoidBone = body.chains[limb]!.parent!;
  const parentIndex: number = AutoMovieCoreBoneIndex[parent];
  const carrier: number | undefined = on === undefined
    ? undefined
    : AutoMovieCoreBoneIndex[on];
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(
      on === undefined ? [parent] : [parent, on],
    );
  return (pose: IAutoMoviePose): IPreparedLimbGoal => {
    const bones: IAutoMovieResolvedBones = demand.map(pose);
    const goal: IPreparedLimbGoal = read(
      AutoMovieCoreRigidTransform.bone(bones[parentIndex]!),
      pose,
    );
    if (carrier === undefined) return goal;
    return {
      ...goal,
      ...AutoMovieCoreRigidTransform.prepareRelative(
        AutoMovieCoreRigidTransform.bone(bones[carrier]!),
      )(goal),
    };
  };
}

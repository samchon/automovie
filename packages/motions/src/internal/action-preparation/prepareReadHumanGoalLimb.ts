import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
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
  const parentIndex: number = AutoMovieEngineBoneIndex[parent];
  const carrier: number | undefined = on === undefined
    ? undefined
    : AutoMovieEngineBoneIndex[on];
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(
      on === undefined ? [parent] : [parent, on],
    );
  return (pose: IAutoMoviePose): IPreparedLimbGoal => {
    const bones: IAutoMovieResolvedBones = demand.map(pose);
    const goal: IPreparedLimbGoal = read(
      AutoMovieEngineRigidTransform.bone(bones[parentIndex]!),
      pose,
    );
    if (carrier === undefined) return goal;
    return {
      ...goal,
      ...AutoMovieEngineRigidTransform.prepareRelative(
        AutoMovieEngineRigidTransform.bone(bones[carrier]!),
      )(goal),
    };
  };
}

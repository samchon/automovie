import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../../perform/internal/IPreparedLimbGoal";
import { readPosedLimb } from "../../perform/internal/readPosedLimb";

/*
 * The frame a displayed pose holds a limb's end in, in the world or in a bone's
 * frame, with its swivel and twist.
 */
export function readHumanGoalLimb(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  on: AutoMovieHumanoidBone | undefined,
  pose: IAutoMoviePose,
): IPreparedLimbGoal {
  const bones: IAutoMovieSkeletonPoseResolution.IReading =
    context.body.poseResolution.read(pose);
  const goal: IPreparedLimbGoal = readPosedLimb(
    context.body,
    limb,
    AutoMovieEngineRigidTransform.bone(
      bones.bone(bones.index(context.body.chains[limb]!.parent!)),
    ),
    pose,
  );
  return on === undefined
    ? goal
    : {
        ...goal,
        ...AutoMovieEngineRigidTransform.relative(
          AutoMovieEngineRigidTransform.bone(bones.bone(bones.index(on))),
          goal,
        ),
      };
}

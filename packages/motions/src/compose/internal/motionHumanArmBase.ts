import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
} from "@automovie/interface";

import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { clearHumanLimbGoal, clearHumanLimbGoalExternal } from "../../posture/internal/humanLimbGoalClear";

/*
 * What the arms are read against at an instant: the pose with the planned
 * arms in it, the segments their goals keep clear of or lay the hands on
 * (another body's), what no human body carries, and, on an arm's hold, the
 * segments its hand rests on, another body's and its own. With two arms, each
 * also reads a base of its own (`IBase.arms`): every goal's cleared segments,
 * and only its own goal's rests, so a segment one hand rests on is no
 * obstacle or rest of the other arm unless a goal clears it (a steadying
 * palm's presented hand, which the ring hand slides onto); the other arm
 * itself is the crossing pair, read on its own trajectory.
 * Parameter pose: The pose at the instant.
 * Parameter arms: Each arm's goal at the instant and whether it is on its hold.
 * Returns: The base.
 */
export function motionHumanArmBase(
  pose: IAutoMoviePose,
  arms: readonly IMotionHumanArmBaseArm[],
): HumanArmTrajectory.IProblem["bases"][number] {
  const externals: IAutoMovieMotionHumanColliders.IExternal[] = arms.flatMap(
    ({
      goal,
    }: IMotionHumanArmBaseArm): IAutoMovieMotionHumanColliders.IExternal[] => [
      ...clearHumanLimbGoalExternal(goal),
    ],
  );
  const cleared: IAutoMovieMotionHumanColliders.IPlaced[] = arms.flatMap(
    ({
      goal,
    }: IMotionHumanArmBaseArm): IAutoMovieMotionHumanColliders.IPlaced[] => [
      ...clearHumanLimbGoal(goal),
    ],
  );
  const rests: IAutoMovieMotionHumanColliders.IPlaced[] = arms.flatMap(
    (
      arm: IMotionHumanArmBaseArm,
    ): IAutoMovieMotionHumanColliders.IPlaced[] => [...rested(arm)],
  );
  const restsOwn: AutoMovieHumanoidBone[] = arms.flatMap(
    (arm: IMotionHumanArmBaseArm): AutoMovieHumanoidBone[] => [...owned(arm)],
  );
  const union: HumanArmTrajectory.IProblem["bases"][number] = {
    pose,
    others: [
      ...cleared,
      ...arms.flatMap(
        ({
          goal,
        }: IMotionHumanArmBaseArm): IAutoMovieMotionHumanColliders.IPlaced[] => [
          ...(goal.rests ?? []),
        ],
      ),
    ],
    ...(rests.length === 0 ? {} : { rests }),
    ...(restsOwn.length === 0 ? {} : { restsOwn }),
    ...(externals.length === 0 ? {} : { externals }),
  };
  if (arms.length < 2) return union;
  return {
    ...union,
    arms: arms.map(
      (
        arm: IMotionHumanArmBaseArm,
      ): HumanArmTrajectory.IProblem["bases"][number] => ({
        pose,
        others: [...cleared, ...(arm.goal.rests ?? [])],
        ...(rested(arm).length === 0 ? {} : { rests: rested(arm) }),
        ...(owned(arm).length === 0 ? {} : { restsOwn: owned(arm) }),
        ...(externals.length === 0 ? {} : { externals }),
      }),
    ),
  };
}

/*
 * One arm's goal at an instant.
 */
export interface IMotionHumanArmBaseArm {
  /*
   * The goal.
   */
  goal: IAutoMovieHumanLimbGoal;

  /*
   * Whether the arm is on its hold.
   */
  holding: boolean;
}

/*
 * Another body's segments an arm's hand rests on, on its hold.
 */
function rested(
  arm: IMotionHumanArmBaseArm,
): readonly IAutoMovieMotionHumanColliders.IPlaced[] {
  return arm.holding ? (arm.goal.rests ?? []) : [];
}

/*
 * The performer's own segments an arm's hand rests on, on its hold.
 */
function owned(arm: IMotionHumanArmBaseArm): IAutoMovieHumanLimbGoal.OwnRests {
  return arm.holding ? (arm.goal.restsOwn ?? []) : [];
}

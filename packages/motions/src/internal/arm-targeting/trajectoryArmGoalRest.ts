import type { IAutoMovieMotionHumanArmAngles } from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import type { ITrajectoryArmGoalArm } from "./ITrajectoryArmGoalArm";
import type { ITrajectoryArmGoalContext } from "./ITrajectoryArmGoalContext";

/**
 * An arm's rest: the one its law states, else the arm as the action is
 * entered (`humanArmAnglesAngles` of the entry pose), so a
 * trajectory plans from the
 * entry state (motion laws, law-design.md "Entry state").
 * Parameter context: The action's context.
 * Parameter arm: The arm.
 * Returns: Its rest angles.
 */
export function trajectoryArmGoalRest(
  context: ITrajectoryArmGoalContext,
  arm: Pick<ITrajectoryArmGoalArm, TrajectoryArmGoalRestArm>,
): IAutoMovieMotionHumanArmAngles.IAngles {
  return (
    arm.rest ??
    prepareHumanArmAnglesAngles(arm.side)(context.entry.pose)
  );
}

/**
 * The alternatives of `TrajectoryArmGoalRestArm`'s site.
 */
type TrajectoryArmGoalRestArm = "side" | "rest";

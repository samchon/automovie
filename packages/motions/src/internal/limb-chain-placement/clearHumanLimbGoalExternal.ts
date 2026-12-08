import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import {
  prepareClearedHumanLimbGoals as grownSet,
} from "./prepareClearedHumanLimbGoals";

/**
 * A goal's non-human colliders, grown by its clearance.
 * Parameter goal: The goal.
 * Returns: Its external set; empty when it has none.
 */
export function clearHumanLimbGoalExternal(
  goal: IAutoMovieHumanLimbGoal,
): readonly IAutoMovieMotionHumanColliders.IExternal[] {
  return grownSet(goal.clearExternal ?? [], goal.clearance ?? 0);
}

import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import {
  prepareClearedHumanLimbGoals as grownSet,
} from "./prepareClearedHumanLimbGoals";

/**
 * The colliders a limb goal keeps the arm clear of, grown by the goal's
 * `clearance` (`IAutoMovieHumanLimbGoal.clearance`), so the planner's own gap
 * holds that much farther out without its gap logic changing.
 *
 * Each grown shape contains the shape's Minkowski sum with a ball of the
 * clearance's radius. A sphere's and a capsule's radius grow by the clearance,
 * which is that sum exactly. A box's half extents grow by it, which contains
 * the sum. A hull is scaled about its centre by one plus the clearance over
 * its inradius about that centre (the least distance to a face plane), since
 * a convex body holding that ball, so scaled, contains the sum; a hull of no
 * volume becomes its bounding sphere about its centre, grown. A goal with no
 * clearance returns its sets by identity.
 */
export function clearHumanLimbGoal(
  goal: IAutoMovieHumanLimbGoal,
): readonly IAutoMovieMotionHumanColliders.IPlaced[] {
  return grownSet(goal.clear ?? [], goal.clearance ?? 0);
}

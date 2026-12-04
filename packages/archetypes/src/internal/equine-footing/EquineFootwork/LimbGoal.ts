import type { IAutoMovieTransform } from "@automovie/interface";
import type { IGoal } from "../../quadruped-placement/QuadrupedRidePose";

/**
 * A hoof's goal at a film second, from its gait's goal in the body's world
 * placement.
 */
export type LimbGoal = (
  t: number,
  goal: IGoal,
  placement: IAutoMovieTransform,
) => IGoal;

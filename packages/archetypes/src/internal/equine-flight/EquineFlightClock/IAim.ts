import type { IGoal } from "../../quadruped-placement/QuadrupedRidePose";

/**
 * A hoof's goal at a trajectory state and a swing share, as the hoof track gives
 * it.
 */
export type IAim = Pick<
  IGoal,
  "x" | "z" | "orientation" | "surface"
>;

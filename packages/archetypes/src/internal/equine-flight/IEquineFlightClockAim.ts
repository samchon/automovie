import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";

/**
 * A hoof's goal at a trajectory state and a swing share, as the hoof track gives
 * it.
 */
export type IEquineFlightClockAim = Pick<
  IQuadrupedRidePoseGoal,
  "x" | "z" | "orientation" | "surface"
>;

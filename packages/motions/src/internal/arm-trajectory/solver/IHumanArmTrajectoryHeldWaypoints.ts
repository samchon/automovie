import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

/**
 * Each arm's coordinates at authored hold waypoints, in problem order.
 */
export type IHumanArmTrajectoryHeldWaypoints = readonly (readonly (
  | IAutoMovieMotionHumanArmClearance.IArm
  | undefined
)[])[];

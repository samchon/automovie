import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

/**
 * Relative angular-momentum share and absolute kg m²/s budget.
 */
export type MomentumTolerance = Pick<
  IAutoMovieIntegrateMotionTrajectory.ITolerance,
  "relative" | "absolute"
>;

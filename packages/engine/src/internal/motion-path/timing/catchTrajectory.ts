import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { MotionTrajectoryFailure } from "./MotionTrajectoryFailure";

/**
 * Run the trajectory solver and report its diagnosed constraints at the
 * public boundary. Programming errors propagate.
 */
export function catchTrajectory(
  plan: () => IAutoMovieMotionTrajectory.IPlan,
): IAutoMovieMotionTrajectory.IResult {
  try {
    return { success: true, value: plan() };
  } catch (error) {
    if (error instanceof MotionTrajectoryFailure)
      return { success: false, value: null, errors: error.errors };
    throw error;
  }
}

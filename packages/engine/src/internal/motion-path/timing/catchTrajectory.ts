import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { MotionTrajectoryFailure } from "./MotionTrajectoryFailure";

/**
 * Run a planner and turn its first defect (`refuseTrajectory`) into the failure
 * result; any other error is a defect of the engine and propagates.
 */
export function catchTrajectory(
  plan: () => IAutoMovieMotionTrajectory.IPlan,
): IAutoMovieMotionTrajectory.IResult {
  try {
    return { success: true, plan: plan() };
  } catch (error) {
    if (error instanceof MotionTrajectoryFailure) return error.failure;
    throw error;
  }
}

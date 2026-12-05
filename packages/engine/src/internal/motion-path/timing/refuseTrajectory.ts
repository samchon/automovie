import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { MotionTrajectoryFailure } from "./MotionTrajectoryFailure";

/**
 * Raise a trajectory defect, which `catchTrajectory` turns into the plan's failure at
 * the owner's boundary.
 */
export function refuseTrajectory(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
  feasible: IAutoMovieMotionTrajectory.IRange | null = null,
): never {
  throw new MotionTrajectoryFailure({
    success: false,
    axis,
    value,
    feasible,
    reason,
    fix,
  });
}

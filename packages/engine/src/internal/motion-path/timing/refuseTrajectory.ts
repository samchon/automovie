import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { MotionTrajectoryFailure } from "./MotionTrajectoryFailure";
import { readMotionTrajectoryError } from "./readMotionTrajectoryError";

/**
 * Raise a trajectory defect, which `catchTrajectory` turns into the plan's failure at
 * the owner's boundary.
 */
export function refuseTrajectory(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
  feasible: IAutoMovieMotionTrajectory.IError["feasible"] = null,
  kind?: IAutoMovieMotionTrajectory.IError["kind"],
): never {
  throw new MotionTrajectoryFailure([
    readMotionTrajectoryError(axis, value, reason, fix, feasible, kind),
  ]);
}

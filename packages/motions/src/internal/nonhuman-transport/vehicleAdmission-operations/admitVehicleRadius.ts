import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDriveFailure,
} from "@automovie/interface";

/**
 * A bend tighter than the root's distance to the axle the turn centre lies
 * on, which no turn centre on that axle's line gives.
 */
export function admitVehicleRadius(
  rear: number,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): IAutoMovieMotionVehicleDriveFailure | null {
  for (const bend of trajectory.bends)
    if (bend.radius < rear)
      return {
        success: false,
        axis: bend.radiusField,
        value: bend.radius,
        feasible: { type: "range", minimum: rear, maximum: null, unit: "m" },
        reason: `a ${bend.radius} m bend at ${bend.time} s is tighter than the ${rear} m from the vehicle's root to its axle`,
        fix: "widen the bend",
      };
  return null;
}

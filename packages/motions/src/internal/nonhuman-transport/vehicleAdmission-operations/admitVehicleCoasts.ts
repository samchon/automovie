import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
} from "@automovie/interface";

/**
 * Coasts out of trajectory order, overlapping, empty or past the trajectory's end.
 */
export function admitVehicleCoasts(
  coasts: readonly IAutoMovieMotionVehicleDrive.ICoast[],
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): IAutoMovieMotionVehicleDriveFailure | null {
  for (let i: number = 0; i < coasts.length; ++i) {
    const coast: IAutoMovieMotionVehicleDrive.ICoast = coasts[i]!;
    const previous: number = i === 0 ? 0 : coasts[i - 1]!.to;
    if (
      coast.from >= previous &&
      coast.to > coast.from &&
      coast.to <= trajectory.length
    )
      continue;
    return {
      success: false,
      axis: `coasts[${i}]`,
      value: coast.from,
      feasible: {
        type: "range",
        minimum: previous,
        maximum: trajectory.length,
        unit: "m",
      },
      reason:
        "each coast must lie on the trajectory after the one before it, with its end after its start",
      fix: "give increasing, non-overlapping coasts within the trajectory's length",
    };
  }
  return null;
}

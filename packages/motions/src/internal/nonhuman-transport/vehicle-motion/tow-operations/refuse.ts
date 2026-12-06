import type { IAutoMovieMotionVehicleDriveFailure } from "@automovie/interface";
import { axis } from "./axis";

/** A refusal at a field. */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): IAutoMovieMotionVehicleDriveFailure {
  return { success: false, axis, value, feasible: null, reason, fix };
}

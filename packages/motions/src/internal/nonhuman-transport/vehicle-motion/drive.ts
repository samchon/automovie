import type { IAutoMovieMotionVehicleDrive } from "@automovie/interface";

import type { VehicleDriveRefusal } from "../VehicleDriveRefusal";
import type { IVehicleRide } from "../vehicleRide";
import { prepare } from "./drive-operations/prepare";
import { publishVehicleDrive } from "./publishVehicleDrive";

/**
 * Plan a vehicle along a trajectory.
 *
 * Accelerator and brake demand use SAE J1263's coast-down model.
 *
 * @see https://cyclingweekly.com/fitness/training/bike-handling-techniques-improve-cornering-148960 for pedal position through a turn.
 * @see https://rowingcanada.org/uploads/2020/11/Canadian-Rowing-Model-Technique_FINAL.pdf for holding blade depth through extraction.
 */
export function drive<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  const ride: IVehicleRide<Link> | VehicleDriveRefusal =
    prepare(props);
  if ("success" in ride) return ride;
  return publishVehicleDrive(props, ride);
}

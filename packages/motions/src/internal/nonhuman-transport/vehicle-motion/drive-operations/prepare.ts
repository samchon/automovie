import type {
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
} from "@automovie/interface";

import { driveAckermann } from "../../driveAckermann";
import { driveDifferential } from "../../driveDifferential";
import { driveHull } from "../../driveHull";
import { driveTracked } from "../../driveTracked";
import { driveTwoWheel } from "../../driveTwoWheel";
import { admitVehicleLinks } from "../../vehicleAdmission";
import { type IVehicleRide } from "../../vehicleRide";
import { vehicleRoles } from "../../vehicleRoles";

/**
 * Admit a ride's links and prepare its variant.
 */
export function prepare<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
): IVehicleRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const linked: IAutoMovieMotionVehicleDriveFailure | null =
    admitVehicleLinks(props.entity, vehicleRoles(props.vehicle));
  if (linked !== null) return linked;
  switch (props.vehicle.type) {
    case "ackermann":
      return driveAckermann(props, props.vehicle);
    case "differential":
      return driveDifferential(props, props.vehicle);
    case "two-wheel":
      return driveTwoWheel(props, props.vehicle);
    case "tracked":
      return driveTracked(props, props.vehicle);
    case "hull":
      return driveHull(props, props.vehicle);
  }
}

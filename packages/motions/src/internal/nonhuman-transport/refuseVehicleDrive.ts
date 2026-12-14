import type { VehicleDriveRefusal } from "./VehicleDriveRefusal";
import { refuseVehicleDriveError } from "./refuseVehicleDriveError";

/**
 * A drive refusal at an authored field, with no feasible range.
 *
 * @param axis The field that breaks its condition.
 * @param value The field's value.
 * @param reason Why the vehicle cannot make the ride.
 * @param fix How to author the field instead; absent, the reason states it.
 */
export function refuseVehicleDrive(
  axis: string,
  value: unknown,
  reason: string,
  fix: string = reason,
): VehicleDriveRefusal {
  return refuseVehicleDriveError({ axis, value, feasible: null, reason, fix });
}

import type { VehicleDriveRefusal } from "../../VehicleDriveRefusal";
import { refuseVehicleDriveError } from "../../refuseVehicleDriveError";

/** A refusal at a field. */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): VehicleDriveRefusal {
  return refuseVehicleDriveError({ axis, value, feasible: null, reason, fix });
}

import { refuseVehicleDriveError } from "../../refuseVehicleDriveError";
import type { VehicleDriveRefusal } from "../../VehicleDriveRefusal";

/** A refusal at a field. */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): VehicleDriveRefusal {
  return refuseVehicleDriveError({ axis, value, feasible: null, reason, fix });
}

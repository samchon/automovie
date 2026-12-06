import type { IVehicleRole } from "../vehicleAdmission";

/** A link the sheet names, with its field and the joint types it may be. */
export function role<Link extends string>(
  link: Link,
  field: string,
  types: readonly string[],
): IVehicleRole<Link> {
  return { link, field, types };
}

import type {
  IAutoMovieEntity,
  IAutoMovieMotionVehicleDriveFailure,
} from "@automovie/interface";

import type { IVehicleRole } from "./IVehicleRole";

/*
 * The refusals a vehicle's ride owes before it is planned, each in the
 * trajectory's failure shape so an author fixes a ride and a trajectory the same way.
 */
/**
 * The first link the sheet names that the rig lacks, or that names a joint
 * of the wrong type for its role.
 */
export function admitVehicleLinks<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  roles: readonly IVehicleRole<Link>[],
): IAutoMovieMotionVehicleDriveFailure | null {
  for (const role of roles) {
    const type: string | undefined = entity.rig.bones.find(
      (bone: IAutoMovieEntity<Link>["rig"]["bones"][number]): boolean =>
        bone.bone === role.link,
    )?.joint.type;
    if (type !== undefined && role.types.includes(type)) continue;
    return {
      success: false,
      axis: role.field,
      value: 0,
      feasible: null,
      reason:
        type === undefined
          ? `the vehicle's rig has no link ${role.link}`
          : `the link ${role.link} is a ${type} joint, not ${role.types.join(" or ")}`,
      fix: `name a ${role.types.join(" or ")} link of the vehicle's rig`,
    };
  }
  return null;
}

import type { IAutoMovieVehicle } from "@automovie/interface";

import type { IVehicleRole } from "./vehicleAdmission";
import { BOUNDED } from "./vehicleRoles-operations/BOUNDED";
import { SLIDING } from "./vehicleRoles-operations/SLIDING";
import { TURNING } from "./vehicleRoles-operations/TURNING";
import { kinds } from "./vehicleRoles-operations/kinds";
import { role } from "./vehicleRoles-operations/role";

/**
 * Every link a vehicle's sheet names, with the field that names it and the
 * joint types its role takes: a spin or crank turns about one axis without or
 * within a bound, a steer, column, fork or oar link turns within a bound, a
 * strut slides, and a pedal turns or slides.
 */
export function vehicleRoles<Link extends string>(
  vehicle: IAutoMovieVehicle<Link>,
): IVehicleRole<Link>[] {
  const wheels: readonly IAutoMovieVehicle.IWheel<Link>[] =
    vehicle.type === "hull" ? [] : vehicle.wheels;
  return [
    ...wheels.flatMap(
      (
        wheel: IAutoMovieVehicle.IWheel<Link>,
        i: number,
      ): IVehicleRole<Link>[] => [
        role(wheel.spin, `vehicle.wheels[${i}].spin`, TURNING),
        ...(wheel.steer === undefined
          ? []
          : [role(wheel.steer, `vehicle.wheels[${i}].steer`, BOUNDED)]),
        ...(wheel.strut === undefined
          ? []
          : [role(wheel.strut, `vehicle.wheels[${i}].strut`, SLIDING)]),
      ],
    ),
    ...kinds(vehicle),
  ];
}

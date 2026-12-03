import type { IAutoMovieVehicle } from "@automovie/interface";

import type { vehicleAdmission } from "./vehicleAdmission";

/*
 * Every link a vehicle's sheet names, with the field that names it and the
 * joint types its role takes: a spin or crank turns about one axis without or
 * within a bound, a steer, column, fork or oar link turns within a bound, a
 * strut slides, and a pedal turns or slides.
 */
export function vehicleRoles<Link extends string>(
  vehicle: IAutoMovieVehicle<Link>,
): vehicleAdmission.IRole<Link>[] {
  const wheels: readonly IAutoMovieVehicle.IWheel<Link>[] =
    vehicle.type === "hull" ? [] : vehicle.wheels;
  return [
    ...wheels.flatMap(
      (
        wheel: IAutoMovieVehicle.IWheel<Link>,
        i: number,
      ): vehicleAdmission.IRole<Link>[] => [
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

/*
 * The links a vehicle's own kind names beyond its wheels.
 */
function kinds<Link extends string>(
  vehicle: IAutoMovieVehicle<Link>,
): vehicleAdmission.IRole<Link>[] {
  switch (vehicle.type) {
    case "ackermann":
      return [
        role(vehicle.column, "vehicle.column", BOUNDED),
        ...(vehicle.accelerator === undefined
          ? []
          : [
              role(
                vehicle.accelerator.link,
                "vehicle.accelerator.link",
                PEDAL,
              ),
            ]),
        ...(vehicle.brake === undefined
          ? []
          : [role(vehicle.brake.link, "vehicle.brake.link", PEDAL)]),
      ];
    case "two-wheel":
      return [
        ...(vehicle.fork === undefined
          ? []
          : [role(vehicle.fork, "vehicle.fork", BOUNDED)]),
        ...(vehicle.chain === undefined
          ? []
          : [role(vehicle.chain.crank, "vehicle.chain.crank", TURNING)]),
      ];
    case "hull": {
      if (vehicle.oars === undefined) return [];
      const oars: IAutoMovieVehicle.IOars<Link> = vehicle.oars;
      return [
        ...oars.sweep.map(
          (link: Link, i: number): vehicleAdmission.IRole<Link> =>
            role(link, `vehicle.oars.sweep[${i}]`, BOUNDED),
        ),
        ...oars.lift.map(
          (link: Link, i: number): vehicleAdmission.IRole<Link> =>
            role(link, `vehicle.oars.lift[${i}]`, BOUNDED),
        ),
        ...(oars.feather ?? []).map(
          (link: Link, i: number): vehicleAdmission.IRole<Link> =>
            role(link, `vehicle.oars.feather[${i}]`, BOUNDED),
        ),
      ];
    }
    case "differential":
    case "tracked":
      return [];
  }
}

/* A link the sheet names, with its field and the joint types it may be. */
function role<Link extends string>(
  link: Link,
  field: string,
  types: readonly string[],
): vehicleAdmission.IRole<Link> {
  return { link, field, types };
}

/* A joint about one axis, bounded or not: a wheel's spin, a crank. */
const TURNING: readonly string[] = ["revolute", "continuous"];

/* A bounded joint about one axis: a steer, a column, a fork, an oar. */
const BOUNDED: readonly string[] = ["revolute"];

/* A joint along one axis: a strut. */
const SLIDING: readonly string[] = ["prismatic"];

/* A pedal, which turns about its pivot or slides. */
const PEDAL: readonly string[] = ["revolute", "prismatic"];

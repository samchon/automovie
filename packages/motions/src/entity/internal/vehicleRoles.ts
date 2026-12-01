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
  const list: vehicleAdmission.IRole<Link>[] = [];
  function add(link: Link, field: string, types: readonly string[]): void {
    list.push({ link, field, types });
  }
  const wheels: readonly IAutoMovieVehicle.IWheel<Link>[] =
    vehicle.type === "hull" ? [] : vehicle.wheels;
  wheels.forEach((wheel: IAutoMovieVehicle.IWheel<Link>, i: number): void => {
    add(wheel.spin, `vehicle.wheels[${i}].spin`, TURNING);
    if (wheel.steer !== undefined)
      add(wheel.steer, `vehicle.wheels[${i}].steer`, BOUNDED);
    if (wheel.strut !== undefined)
      add(wheel.strut, `vehicle.wheels[${i}].strut`, SLIDING);
  });
  switch (vehicle.type) {
    case "ackermann":
      add(vehicle.column, "vehicle.column", BOUNDED);
      if (vehicle.accelerator !== undefined)
        add(vehicle.accelerator.link, "vehicle.accelerator.link", PEDAL);
      if (vehicle.brake !== undefined)
        add(vehicle.brake.link, "vehicle.brake.link", PEDAL);
      break;
    case "two-wheel":
      if (vehicle.fork !== undefined)
        add(vehicle.fork, "vehicle.fork", BOUNDED);
      if (vehicle.chain !== undefined)
        add(vehicle.chain.crank, "vehicle.chain.crank", TURNING);
      break;
    case "hull":
      if (vehicle.oars !== undefined) {
        const oars: IAutoMovieVehicle.IOars<Link> = vehicle.oars;
        oars.sweep.forEach((link: Link, i: number): void =>
          add(link, `vehicle.oars.sweep[${i}]`, BOUNDED),
        );
        oars.lift.forEach((link: Link, i: number): void =>
          add(link, `vehicle.oars.lift[${i}]`, BOUNDED),
        );
        (oars.feather ?? []).forEach((link: Link, i: number): void =>
          add(link, `vehicle.oars.feather[${i}]`, BOUNDED),
        );
      }
      break;
    case "differential":
    case "tracked":
      break;
  }
  return list;
}

/* A joint about one axis, bounded or not: a wheel's spin, a crank. */
const TURNING: readonly string[] = ["revolute", "continuous"];

/* A bounded joint about one axis: a steer, a column, a fork, an oar. */
const BOUNDED: readonly string[] = ["revolute"];

/* A joint along one axis: a strut. */
const SLIDING: readonly string[] = ["prismatic"];

/* A pedal, which turns about its pivot or slides. */
const PEDAL: readonly string[] = ["revolute", "prismatic"];

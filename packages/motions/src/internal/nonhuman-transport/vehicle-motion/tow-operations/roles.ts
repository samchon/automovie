import type { IAutoMovieVehicle } from "@automovie/interface";

import { type IVehicleRole } from "../../vehicleAdmission";
import { TURNING } from "../../vehicleRoles-operations/TURNING";

/** The links a towed sheet names, with the joint types their roles take. */
export function roles<Link extends string>(
  sheet: IAutoMovieVehicle.ITowed<Link>,
): IVehicleRole<Link>[] {
  const list: IVehicleRole<Link>[] = sheet.wheels.map(
    (
      wheel: IAutoMovieVehicle.IWheel<Link>,
      i: number,
    ): IVehicleRole<Link> => ({
      link: wheel.spin,
      field: `vehicle.wheels[${i}].spin`,
      types: TURNING,
    }),
  );
  if (sheet.front !== undefined) {
    list.push({
      link: sheet.front.turn,
      field: "vehicle.front.turn",
      types: ["revolute"],
    });
    if (sheet.front.pitch !== undefined)
      list.push({
        link: sheet.front.pitch,
        field: "vehicle.front.pitch",
        types: ["revolute"],
      });
    sheet.front.wheels.forEach(
      (wheel: IAutoMovieVehicle.IWheel<Link>, i: number): void => {
        list.push({
          link: wheel.spin,
          field: `vehicle.front.wheels[${i}].spin`,
          types: TURNING,
        });
      },
    );
  }
  return list;
}

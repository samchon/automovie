import type { IAutoMovieMotionVehicleDrive } from "@automovie/interface";

import type { AutoMovieMotionVehicle } from "../../../primitives/entity/vehicle/AutoMovieMotionVehicle";
import { drive } from "./drive";

/** Lock the rear wheels on the specified stretch with the chassis aligned to the course. */
export function skid<Link extends string>(
  { slide, ...ride }: AutoMovieMotionVehicle.ISkid<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  return drive({ ...ride, slips: [{ ...slide, angle: 0, handbrake: true }] });
}

import type { IAutoMovieMotionVehicleDrive } from "@automovie/interface";

import type { AutoMovieMotionVehicle } from "../../../primitives/entity/vehicle/AutoMovieMotionVehicle";
import { drive } from "./drive";

/** Lock the rear wheels and yaw the chassis through the authored turn. */
export function handbrakeTurn<Link extends string>(
  { slide, ...ride }: AutoMovieMotionVehicle.ISlide<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  return drive({ ...ride, slips: [{ ...slide, handbrake: true }] });
}

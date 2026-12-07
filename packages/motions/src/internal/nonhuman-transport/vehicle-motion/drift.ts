import type { IAutoMovieMotionVehicleDrive } from "@automovie/interface";

import type { AutoMovieMotionVehicle } from "../../../entity/AutoMovieMotionVehicle";
import { drive } from "./drive";

/** Countersteer through a slide with the rear wheels rolling. */
export function drift<Link extends string>(
  { slide, ...ride }: AutoMovieMotionVehicle.ISlide<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  return drive({ ...ride, slips: [{ ...slide, handbrake: false }] });
}

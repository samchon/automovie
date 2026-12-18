import type { IAutoMovieMotionVehicleDrive } from "@automovie/interface";

import type { IVehicleSlide } from "./IVehicleSlide";
import { drive } from "./drive";

/** Countersteer through a slide with the rear wheels rolling. */
export function drift<Link extends string>(
  { slide, ...ride }: IVehicleSlide<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  return drive({ ...ride, slips: [{ ...slide, handbrake: false }] });
}

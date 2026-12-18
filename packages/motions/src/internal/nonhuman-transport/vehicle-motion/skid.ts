import type { IAutoMovieMotionVehicleDrive } from "@automovie/interface";

import type { IVehicleSkid } from "./IVehicleSkid";
import { drive } from "./drive";

/** Lock the rear wheels on the specified stretch with the chassis aligned to the course. */
export function skid<Link extends string>(
  { slide, ...ride }: IVehicleSkid<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  return drive({ ...ride, slips: [{ ...slide, angle: 0, handbrake: true }] });
}

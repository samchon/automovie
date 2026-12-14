import {
  AutoMovieCoreMotionBallistic,
  AutoMovieCorePhysicalProjectile,
} from "@automovie/core";

import type { IFractureSupport } from "./IFractureSupport";

/** Read the first contact before the end of the common vertical path. */
export function checkFractureFloor(
  flight: AutoMovieCoreMotionBallistic.IFlightLeg,
  floor: IFractureSupport["floor"],
): ReturnType<typeof AutoMovieCorePhysicalProjectile.firstPlaneContact> {
  return AutoMovieCorePhysicalProjectile.firstPlaneContact(flight, [floor], {
    window: flight.interval,
  });
}

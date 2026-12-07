import {
  AutoMovieEngineMotionBallistic,
  AutoMovieEnginePhysicalProjectile,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";

import type { IFractureSupport } from "./IFractureSupport";

/** Refuse a first contact before the end of the common vertical path. */
export function checkFractureFloor(
  flight: AutoMovieEngineMotionBallistic.IFlightLeg,
  floor: IFractureSupport["floor"],
):
  | { success: true }
  | IAutoMovieEngineRefusal<
      "floor" | AutoMovieEnginePhysicalProjectile.PlaneContactRefusal
    > {
  const contact: ReturnType<
    typeof AutoMovieEnginePhysicalProjectile.firstPlaneContact
  > = AutoMovieEnginePhysicalProjectile.firstPlaneContact(flight, [floor], {
    window: flight.interval,
  });
  if (!contact.success) return contact;
  if (contact.value !== null)
    return {
      success: false,
      type: "floor",
      axis: "floor",
      value: flight.placement.offset + contact.value.time,
      feasible: null,
      fix: "Start clear of the floor and end the fall by its first contact.",
    };
  return { success: true };
}

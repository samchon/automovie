import { AutoMovieEngineGravity } from "@automovie/engine";

import type { IPivot } from "./IPivot";
import type { IPlan } from "./IPlan";
import { TURN } from "./TURN";

/**
 * Plan the trunk through a jump.
 * Parameter centre: The rest centre of mass.
 * Parameter push: Both hinds down, film seconds.
 * Parameter takeoff: Final hind liftoff.
 * Parameter landing: First fore landing.
 * Parameter absorb: End of the first fore stance.
 * Returns: The plan.
 */
export function plan(
  centre: IPivot,
  push: number,
  takeoff: number,
  landing: number,
  absorb: number,
): IPlan {
  const flight: number = landing - takeoff;
  return {
    push,
    takeoff,
    landing,
    absorb,
    centre,
    rise: (TURN * flight) / 2,
    turn: -TURN,
    launch:
      (AutoMovieEngineGravity.STANDARD *
        flight *
        (flight + absorb - landing)) /
      (2 * flight + takeoff - push + absorb - landing),
  };
}

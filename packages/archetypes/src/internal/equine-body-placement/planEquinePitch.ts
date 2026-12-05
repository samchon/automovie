import { AutoMovieEngineGravity } from "@automovie/engine";

import type { IEquinePitchPivot } from "./IEquinePitchPivot";
import type { IEquinePitchPlan } from "./IEquinePitchPlan";
import { EQUINE_PITCH_TURN } from "./EQUINE_PITCH_TURN";

/**
 * Plan the trunk through a jump.
 * Parameter centre: The rest centre of mass.
 * Parameter push: Both hinds down, film seconds.
 * Parameter takeoff: Final hind liftoff.
 * Parameter landing: First fore landing.
 * Parameter absorb: End of the first fore stance.
 * Returns: The plan.
 */
export function planEquinePitch(
  centre: IEquinePitchPivot,
  push: number,
  takeoff: number,
  landing: number,
  absorb: number,
): IEquinePitchPlan {
  const flight: number = landing - takeoff;
  return {
    push,
    takeoff,
    landing,
    absorb,
    centre,
    rise: (EQUINE_PITCH_TURN * flight) / 2,
    turn: -EQUINE_PITCH_TURN,
    launch:
      (AutoMovieEngineGravity.STANDARD *
        flight *
        (flight + absorb - landing)) /
      (2 * flight + takeoff - push + absorb - landing),
  };
}

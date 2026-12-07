import { AutoMovieEngineGravity } from "@automovie/engine";

import { EQUINE_PITCH_TURN } from "./EQUINE_PITCH_TURN";
import type { IEquinePitchPivot } from "./IEquinePitchPivot";
import type { IEquinePitchPlan } from "./IEquinePitchPlan";

/**
 * Plan the trunk through a jump.
 * @param centre The rest centre of mass.
 * @param push Both hinds down, film seconds.
 * @param takeoff Final hind liftoff.
 * @param landing First fore landing.
 * @param absorb End of the first fore stance.
 * @returns The plan.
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

import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { STANDARD_GRAVITY } from "../../physical-gravity/STANDARD_GRAVITY";

/**
 * The small-swing angular frequency `ω = sqrt(m g A / I)`, radians per
 * second, multiplied in the archetype track's order so both agree to the
 * bit.
 */
export function motionPendulumFrequency(body: IAutoMovieMotionProfile.IBody): number {
  return Math.sqrt(
    (body.mass * STANDARD_GRAVITY * body.arm) / body.moment,
  );
}

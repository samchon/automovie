import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IJerkProfile } from "./IJerkProfile";
import type { IPathSample } from "./IPathSample";

/**
 * Evaluate from the nearer end using time reversal. Hold outside the move.
 * Ruckig 14c9814f include/ruckig/profile.hpp:210–224 integrates each
 * constant jerk exactly. Factoring the first ramp avoids cubing seconds.
 */
export function readJerkMove(
  profile: IJerkProfile,
  time: number,
): IPathSample | null {
  const { from, to, duration, ramp, plateau, speed, acceleration, jerk } = profile;
  if (time <= 0 || time >= duration || from === to)
    return { position: time <= 0 ? from : to, velocity: 0, acceleration: 0 };
  const reverse: boolean = time > duration / 2;
  const t: number = reverse ? duration - time : time;
  const run: number = 2 * ramp + plateau;
  let displacement: number;
  let velocity: number;
  let a: number;
  if (t < ramp) {
    a = jerk * t;
    velocity = a * t / 2;
    displacement = velocity * t / 3;
  } else if (t < ramp + plateau) {
    const held: number = t - ramp;
    a = acceleration;
    velocity = a * (held + ramp / 2);
    displacement = (a * ramp) * (ramp / 6) + (a * t) * (held / 2);
  } else {
    const left: number = Math.max(0, run - t);
    a = jerk * left;
    const lost: number = a * left / 2;
    velocity = speed - lost;
    displacement = speed * (t - run / 2) + lost * left / 3;
  }
  const position: number = reverse ? to - displacement : from + displacement;
  // Reject binary64 overflow in integrated position, velocity or acceleration.
  return !Math3.overflowsBinary64(position) && !Math3.overflowsBinary64(velocity) && !Math3.overflowsBinary64(a)
    ? { position, velocity, acceleration: reverse ? -a : a }
    : null;
}

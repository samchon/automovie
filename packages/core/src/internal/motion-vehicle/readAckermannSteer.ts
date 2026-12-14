import type { IAutoMovieMotionVehicle } from "@automovie/interface";

import { DEG2RAD as DEGREE } from "../rotation/quaternion/DEG2RAD";

/** Read the wheel angles from a curve the rear axle can follow. */
export function readAckermannSteer(
  wheelbase: number,
  halfTrack: number,
  turn: number,
  bend: number,
  adjacent: number,
): IAutoMovieMotionVehicle.ISteer {
  const opposite: number = wheelbase * bend;
  const half: number = halfTrack * bend;
  const sign: number = Math.sign(turn);
  const inner: number = Math.atan2(opposite, adjacent - half) / DEGREE;
  const outer: number = Math.atan2(opposite, adjacent + half) / DEGREE;
  return {
    left: sign * (turn > 0 ? inner : outer),
    right: sign * (turn > 0 ? outer : inner),
    mean: (sign * Math.atan2(opposite, adjacent)) / DEGREE,
    radius: adjacent / bend,
  };
}

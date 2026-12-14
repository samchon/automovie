import type { IAutoMovieSpeedProfile } from "@automovie/interface";

/** Read the attainable endpoint speeds on a constant-length stretch. */
export function readMotionSpeedProfileReach(
  speed: number,
  length: number,
  acceleration: number,
  deceleration: number,
): IAutoMovieSpeedProfile.IReachResult {
  return {
    minimum: Math.sqrt(Math.max(0, speed * speed - 2 * deceleration * length)),
    maximum: Math.sqrt(speed * speed + 2 * acceleration * length),
  };
}

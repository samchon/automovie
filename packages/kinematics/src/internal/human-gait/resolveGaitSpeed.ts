import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

import type { IGaitManner } from "./IGaitManner";

/**
 * Resolve a gait's level speed in metres per second.
 *
 * The Froude number carries the speed between bodies (Alexander 1984). The
 * manner multiplies it by its `pace` and by `1 / (1 - 0.3 time)` for the Effort
 * factor of time, as the walk's contract defines both.
 */
export function resolveGaitSpeed(gait: IGaitManner, hipHeight: number): number {
  const { pace = 1, effort } = gait.manner ?? {};
  return Math.sqrt(gait.froude * Gravity.STANDARD * hipHeight) * pace /
    (1 -
    0.3 * (effort?.time ??
    0));
}

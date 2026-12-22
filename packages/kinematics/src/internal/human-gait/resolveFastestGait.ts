import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

import type { IGaitManner } from "./IGaitManner";
import { resolveGaitSpeed } from "./resolveGaitSpeed";

// People change from a walk to a run near a Froude number of 0.5 (Alexander
// 1989, Physiological Reviews 69:1199).
const TRANSITION: number = 0.5;

// The fastest running speed measured, m/s (Graubner and Nixdorf 2011, New
// Studies in Athletics 26:19, the men's 100 m of the 2009 World Championships).
const FASTEST: number = 12.35;

/**
 * Resolve the greatest speed a duration may ask of a gait, metres per second.
 *
 * A walk ends where people change to a run, a run at the fastest one measured.
 * A pace that a declaration itself sets above that stands.
 */
export function resolveFastestGait(gait: IGaitManner, hipHeight: number): number {
  return Math.max(resolveGaitSpeed(gait, hipHeight),
    gait.swing > 1 ? FASTEST : Math.sqrt(TRANSITION * Gravity.STANDARD * hipHeight));
}

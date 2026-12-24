import type { IGaitManner } from "./IGaitManner";
import { resolveFastestWalk } from "./resolveFastestWalk";
import { resolveGaitSpeed } from "./resolveGaitSpeed";

/**
 * Resolve the greatest speed a duration may ask of a gait, metres per second.
 *
 * A walk ends where people change to a run, a run at the fastest one measured.
 * A pace that a declaration itself sets above that stands.
 */
export function resolveFastestGait(
  gait: IGaitManner,
  hipHeight: number,
): number {
  return Math.max(
    resolveGaitSpeed(gait, hipHeight),
    gait.swing > 1 ? FASTEST : resolveFastestWalk(hipHeight),
  );
}

// The fastest running speed recorded, 44.72 km/h: 20 m in 1.61 s, from 60 to 80 m
// of the men's 100 m final at the 2009 World Championships.
const FASTEST: number = 12.42;

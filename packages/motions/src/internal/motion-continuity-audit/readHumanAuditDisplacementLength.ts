import type { IAutoMovieVector3 } from "@automovie/interface";

/** Keep hypot rounding at continuity thresholds. */
export function readHumanAuditDisplacementLength(a: IAutoMovieVector3): number {
  return Math.hypot(a.x, a.y, a.z);
}

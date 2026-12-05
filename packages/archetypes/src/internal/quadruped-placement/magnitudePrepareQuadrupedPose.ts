import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Hypot preserves a finite representable coordinate norm without squaring huge
 * components first.
 */
export function magnitudePrepareQuadrupedPose(point: IAutoMovieVector3): number {
  return Math.hypot(point.x, point.y, point.z);
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read the horizontal heading in degrees when its direction is defined. */
export function readHumanGuardHeading(
  direction: IAutoMovieVector3,
  fallback: number,
): number {
  return Math.hypot(direction.x, direction.z) > 1e-9
    ? (Math.atan2(direction.x, direction.z) * 180) / Math.PI
    : fallback;
}

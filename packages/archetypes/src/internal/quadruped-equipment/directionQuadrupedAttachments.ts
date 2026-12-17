import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A bar's sagittal direction, radians from straight down toward `+Z`.
 * @param from The bar's upper joint.
 * @param to Its lower joint.
 * @returns The direction, positive leaning forward.
 */
export function directionQuadrupedAttachments(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number {
  return Math.atan2(to.z - from.z, -(to.y - from.y));
}

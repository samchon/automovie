import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Tell how fast something passes within a plane.
 *
 * @param up Unit normal of the plane.
 */
export function levelSpeed(
  velocity: IAutoMovieVector3,
  up: IAutoMovieVector3,
): number {
  const { addScaled, dot, length } = AutoMovieGeometryVector3;
  return length(addScaled(velocity, up, -dot(velocity, up)));
}

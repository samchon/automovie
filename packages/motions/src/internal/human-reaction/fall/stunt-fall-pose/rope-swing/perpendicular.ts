import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A horizontal unit vector at right angles to a horizontal direction.
 */
export function perpendicular(direction: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: direction.z, y: 0, z: -direction.x };
}

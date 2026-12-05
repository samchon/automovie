import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point's mirror image.
 * Parameter p: The point.
 * Returns: Its image.
 */
export function flip(p: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: -p.x, y: p.y, z: p.z };
}

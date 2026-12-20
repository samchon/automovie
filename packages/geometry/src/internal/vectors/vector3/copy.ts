import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Copy the X, Y and Z components into a fresh record.
 *
 * Drops any further members of the source.
 */
export function copy(a: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x, y: a.y, z: a.z };
}

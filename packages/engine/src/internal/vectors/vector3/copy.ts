import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Copy a vector's components into a fresh record, so a later edit of the
 * source leaves the copy unchanged.
 *
 * @param a The vector.
 * @returns The copy, without the source's further members.
 */
export function copy(a: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x, y: a.y, z: a.z };
}

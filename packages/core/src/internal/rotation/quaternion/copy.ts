import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Copy a quaternion's components into a fresh record, so a later edit of the
 * source leaves the copy unchanged.
 *
 * @param q The quaternion.
 * @returns The copy, without the source's further members.
 */
export function copy(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: q.x, y: q.y, z: q.z, w: q.w };
}

import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A rotation's mirror image, M R M.
 * Parameter q: The rotation.
 * Returns: Its image.
 */
export function turn(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: q.x, y: -q.y, z: -q.z, w: q.w };
}

import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The oriented determinant of three tetrahedron edge vectors.
 *
 * @param a The first edge vector.
 * @param b The second edge vector.
 * @param c The third edge vector.
 * @returns The triple product `a · (b × c)`.
 */
export function humanInteractionMeshSideTriple(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number {
  return AutoMovieCoreVector3.dot(a, AutoMovieCoreVector3.cross(b, c));
}

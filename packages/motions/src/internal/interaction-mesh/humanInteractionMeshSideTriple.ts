import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The oriented determinant of three tetrahedron edge vectors.
 */
export function humanInteractionMeshSideTriple(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number {
  return AutoMovieEngineVector3.dot(a, AutoMovieEngineVector3.cross(b, c));
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../../vectors/vector3/cross";
import { dot } from "../../../vectors/vector3/dot";
import { subtract } from "../../../vectors/vector3/subtract";

/**
 * Read six times a tetrahedron's signed volume.
 *
 * @param p The first vertex.
 * @param q The second vertex.
 * @param r The third vertex.
 * @param s The fourth vertex.
 * @returns `(q − p) · ((r − p) × (s − p))`.
 */
export function readHullSegmentVolume(
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
  r: IAutoMovieVector3,
  s: IAutoMovieVector3,
): number {
  return dot(subtract(q, p), cross(subtract(r, p), subtract(s, p)));
}

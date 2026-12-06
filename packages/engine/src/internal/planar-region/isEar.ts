import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";
import { PLANAR_EPSILON } from "./PLANAR_EPSILON";
import { insideOrOnTriangle } from "./insideOrOnTriangle";

/**
 * Is the corner at `at` an ear: convex, with no other vertex in or on it?
 *
 * A vertex on the proposed diagonal blocks the cut too: skipping it can leave
 * only a zero-area chain for the remaining triangulation. A bridge repeats its
 * endpoints by index; those copies are the triangle's own corners, not
 * blockers.
 */
export function isEar(
  points: readonly IAutoMovieProfilePoint[],
  ring: readonly number[],
  at: number,
): boolean {
  const size: number = ring.length;
  const previousAt: number = (at + size - 1) % size;
  const nextAt: number = (at + 1) % size;
  const previous: IAutoMovieProfilePoint = points[ring[previousAt]!]!;
  const corner: IAutoMovieProfilePoint = points[ring[at]!]!;
  const next: IAutoMovieProfilePoint = points[ring[nextAt]!]!;
  if (planarCross(previous, corner, next) <= PLANAR_EPSILON) return false;
  return ring.every((vertex: number): boolean => {
    if (
      vertex === ring[previousAt] ||
      vertex === ring[at] ||
      vertex === ring[nextAt]
    )
      return true;
    return (
      insideOrOnTriangle(previous, corner, next, points[vertex]!) === false
    );
  });
}

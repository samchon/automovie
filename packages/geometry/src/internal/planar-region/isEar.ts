import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarSide } from "../planar-outline/planarSide";
import { insideOrOnTriangle } from "./insideOrOnTriangle";

/**
 * Is the corner at `at` an ear: convex, with no other vertex in or on it?
 *
 * A vertex on the proposed diagonal blocks the cut too: skipping it can leave
 * only a zero-area chain for the remaining triangulation. A bridge repeats its
 * endpoints by index; those copies are the triangle's own corners, not
 * blockers.
 *
 * @param rounding How far each coordinate may be off.
 */
export function isEar(
  points: readonly IAutoMovieVector2[],
  ring: readonly number[],
  at: number,
  rounding: number = 0,
): boolean {
  const size: number = ring.length;
  const previousAt: number = (at + size - 1) % size;
  const nextAt: number = (at + 1) % size;
  const previous: IAutoMovieVector2 = points[ring[previousAt]!]!;
  const corner: IAutoMovieVector2 = points[ring[at]!]!;
  const next: IAutoMovieVector2 = points[ring[nextAt]!]!;
  if (planarSide(previous, corner, next, rounding) !== 1) return false;
  return ring.every((vertex: number): boolean => {
    if (
      vertex === ring[previousAt] ||
      vertex === ring[at] ||
      vertex === ring[nextAt]
    )
      return true;
    return (
      insideOrOnTriangle(previous, corner, next, points[vertex]!, rounding) === false
    );
  });
}

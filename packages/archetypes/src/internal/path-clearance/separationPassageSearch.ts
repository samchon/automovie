import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { insidePassageSearch } from "./insidePassageSearch";
import { sidesPassageSearch } from "./sidesPassageSearch";

/**
 * The least distance between two convex floor hulls: over every pair of edges,
 * a single point or segment being its own edge, and zero when one holds a
 * vertex of the other.
 */
export function separationPassageSearch(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
): number {
  let least: number = Infinity;
  for (let i: number = 0; i < sidesPassageSearch(a); ++i)
    for (let j: number = 0; j < sidesPassageSearch(b); ++j)
      least = Math.min(
        least,
        AutoMovieEngineMath.segmentSegmentDistance(
          a[i]!,
          a[(i + 1) % a.length]!,
          b[j]!,
          b[(j + 1) % b.length]!,
        ),
      );
  return least > 0 && (insidePassageSearch(a[0]!, b) || insidePassageSearch(b[0]!, a))
    ? 0
    : least;
}

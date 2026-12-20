import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { tupleSegmentsMeet } from "../planar-intersection/tupleSegmentsMeet";

/*
 * Whether any edge of one ring touches or crosses any edge of the other.
 */
export function ringsMeet(
  a: readonly AutoMovieVector2Tuple[],
  b: readonly AutoMovieVector2Tuple[],
): boolean {
  for (let i: number = 0; i < a.length; ++i) {
    const p: AutoMovieVector2Tuple = a[i]!;
    const q: AutoMovieVector2Tuple = a[(i + 1) % a.length]!;
    for (let j: number = 0; j < b.length; ++j)
      if (tupleSegmentsMeet(p, q, b[j]!, b[(j + 1) % b.length]!)) return true;
  }
  return false;
}

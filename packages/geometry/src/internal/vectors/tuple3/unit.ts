import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { norm } from "./norm";

/**
 * Return the unit vector along a three-component array-like vector, or `null`
 * when its norm is zero or overflows.
 */
export function unit(a: ArrayLike<number>): AutoMovieVector3Tuple | null {
  const l: number = norm(a);
  // A huge vector's Euclidean norm can overflow binary64.
  return l > 0 && l < Infinity ? [a[0]! / l, a[1]! / l, a[2]! / l] : null;
}

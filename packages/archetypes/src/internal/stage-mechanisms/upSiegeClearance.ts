import { AutoMovieCoreMath } from "@automovie/core";

/**
 * Move an amplitude toward the upper representable bound, preserving exact
 * zero.
 */
export function upSiegeClearance(value: number): number {
  return value === 0 ? 0 : AutoMovieCoreMath.adjacentFloat64(value, true);
}

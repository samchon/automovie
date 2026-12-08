import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * Move an amplitude toward the upper representable bound, preserving exact
 * zero.
 */
export function upSiegeClearance(value: number): number {
  return value === 0 ? 0 : AutoMovieEngineMath.adjacentFloat64(value, true);
}

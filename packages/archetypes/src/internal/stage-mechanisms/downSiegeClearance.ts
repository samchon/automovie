import { AutoMovieCoreMath } from "@automovie/core";

/**
 * Move arithmetic toward the lower representable bound, preserving exact zeros.
 */
export function downSiegeClearance(value: number): number {
  return value === 0 ? 0 : AutoMovieCoreMath.adjacentFloat64(value, false);
}

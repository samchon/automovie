import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * Move arithmetic toward the lower representable bound, preserving exact zeros.
 */
export function downSiegeClearance(value: number): number {
  return value === 0 ? 0 : AutoMovieEngineMath.adjacentFloat64(value, false);
}

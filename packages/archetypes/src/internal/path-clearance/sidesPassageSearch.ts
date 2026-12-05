import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * How many edges a hull has: one for a point or a segment, else one per vertex.
 */
export function sidesPassageSearch(hull: readonly IAutoMovieVector3[]): number {
  return hull.length < 3 ? 1 : hull.length;
}

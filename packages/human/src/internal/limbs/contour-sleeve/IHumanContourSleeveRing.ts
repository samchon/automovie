import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * One closed planar or near-planar contour ring and its measured outward/distal
 * normal vector, mm.
 */
export interface IHumanContourSleeveRing {
  /** Ordered contour vertices around the ring, mm. */
  readonly points: readonly AutoMovieVector3Tuple[];
  /** Unit or non-zero reference normal defining consistent ring orientation. */
  readonly normal: AutoMovieVector3Tuple;
}

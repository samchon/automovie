import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A band loop's point with its first and second clock derivatives. */
export interface IConstructionLoopPoint {
  /** The point. */
  p: AutoMovieVector3Tuple;

  /** First derivative in the band's clock. */
  d1: AutoMovieVector3Tuple;

  /** Second derivative in the band's clock. */
  d2: AutoMovieVector3Tuple;
}

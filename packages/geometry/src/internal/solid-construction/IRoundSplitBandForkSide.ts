import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A loop's first and second clock derivatives on one side of a fork. */
export interface IRoundSplitBandForkSide {
  /** First derivative in the band's clock. */
  d1: AutoMovieVector3Tuple;

  /** Second derivative in the band's clock. */
  d2: AutoMovieVector3Tuple;
}

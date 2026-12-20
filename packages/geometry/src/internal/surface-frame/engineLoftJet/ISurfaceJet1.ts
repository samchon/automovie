import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** First-order surface loft jet `(p, s, t)` without unused second partials. */
export interface ISurfaceJet1 {
  p: AutoMovieVector3Tuple;
  s: AutoMovieVector3Tuple;
  t: AutoMovieVector3Tuple;
}

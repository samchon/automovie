import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** First-order solid surface jet `(p, u, v)` without second partials. */
export interface ISolidSurfaceJet1 {
  readonly p: AutoMovieVector3Tuple;
  readonly u: AutoMovieVector3Tuple;
  readonly v: AutoMovieVector3Tuple;
}

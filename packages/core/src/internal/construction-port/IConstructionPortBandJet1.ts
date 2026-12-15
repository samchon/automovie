import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** First-order (`D1`) band side jet `(p, s, v)` along share `s` and clock `v`. */
export interface IConstructionPortBandJet1 {
  readonly p: AutoMovieVector3Tuple;
  readonly s: AutoMovieVector3Tuple;
  readonly v: AutoMovieVector3Tuple;
}

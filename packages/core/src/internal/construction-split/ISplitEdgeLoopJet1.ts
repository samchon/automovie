import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** First-order (`D1`) carried boundary curve reading `(p, d1)`. */
export interface ISplitEdgeLoopJet1 {
  readonly p: AutoMovieVector3Tuple;
  readonly d1: AutoMovieVector3Tuple;
}

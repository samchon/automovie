import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** First-order local section jet `(p, s, t)` in the section frame plane. */
export interface ISectionJet1 {
  readonly p: AutoMovieVector2Tuple;
  readonly s: AutoMovieVector2Tuple;
  readonly t: AutoMovieVector2Tuple;
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A rotation about the origin and its inverse. */
export interface ITurnedFrame {
  readonly turn: (p: Readonly<AutoMovieVector3Tuple>) => AutoMovieVector3Tuple;
  readonly back: (p: Readonly<AutoMovieVector3Tuple>) => AutoMovieVector3Tuple;
}

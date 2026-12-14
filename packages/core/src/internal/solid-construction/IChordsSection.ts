import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A wall point at one arc length, with its ball centre and centre rate. */
export interface IChordsSection {
  point: AutoMovieVector3Tuple;
  centre: AutoMovieVector3Tuple;
  rate: AutoMovieVector3Tuple;
}

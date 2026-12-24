import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A point of a skin with the way out of it. */
export interface IHumanSkinPoint {
  readonly at: AutoMovieVector3Tuple;
  readonly out: AutoMovieVector3Tuple;
}

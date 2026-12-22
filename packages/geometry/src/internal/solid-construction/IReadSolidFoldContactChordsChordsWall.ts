import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One wall read as its circle of curvature across the curve. */
export interface IReadSolidFoldContactChordsChordsWall {
  e: AutoMovieVector3Tuple;
  n: AutoMovieVector3Tuple;
  k: number;
}

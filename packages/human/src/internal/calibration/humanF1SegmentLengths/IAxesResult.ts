import type { AutoMovieVector3Tuple } from "@automovie/interface";

export interface IAxesResult {
  hand: [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  foot: [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
}

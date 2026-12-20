import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A shared lattice vertex and its signed density relative to the level. */
export interface IMetaballCorner {
  id: number;
  point: AutoMovieVector3Tuple;
  level: number;
}

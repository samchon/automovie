import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One tested point of a surface and the area it stands for. */
export interface ISurfaceSample {
  triangle: number;
  point: AutoMovieVector3Tuple;
  normal: AutoMovieVector3Tuple;
  area: number;
}

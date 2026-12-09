import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** An oriented anatomical plane: a point on the plane, unit normal, and signed station along its parent path, mm. */
export interface IHumanFacePlane {
  readonly point: AutoMovieVector3Tuple;
  readonly normal: AutoMovieVector3Tuple;
  readonly station: number;
}

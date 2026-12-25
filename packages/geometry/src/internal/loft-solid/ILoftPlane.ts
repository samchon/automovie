import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Plane through a point. */
export interface ILoftPlane {
  readonly point: AutoMovieVector3Tuple;
  /** Direction square to the plane, of any length above zero. */
  readonly normal: AutoMovieVector3Tuple;
}

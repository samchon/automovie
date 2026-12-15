import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** One knot of a curved axis: the path's point at a station. */
export interface IAutoMovieConstructionAxisKnot {
  /** Station, metres, strictly increasing over the path's knots. */
  station: number;

  /** The path's point there, metres in the construction's frame. */
  point: IAutoMovieVector3;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/** Prescribed velocity and quadratic resistance per unit body mass at a knot. */
export interface IStrokeKnot {
  velocity: IAutoMovieVector3;
  resistance: number;
}

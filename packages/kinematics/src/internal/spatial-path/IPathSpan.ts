import type { IAutoMovieVector3 } from "@automovie/interface";

/** A Hermite span parameterized on the unit interval. */
export interface IPathSpan {
  readonly a: IAutoMovieVector3;
  readonly b: IAutoMovieVector3;
  readonly linear: IAutoMovieVector3;
  readonly quadratic: IAutoMovieVector3;
  readonly cubic: IAutoMovieVector3;
  readonly tilt: number;
  readonly endTilt: number;
}

import type {
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The sinusoid of a direction's samples at 0, 90 and 180 degrees. */
export type IAlong = (
  zero: IAutoMovieVector3,
  quarter: IAutoMovieVector3,
  half: IAutoMovieVector3,
) => IAutoMovieSwivelArcs.ISinusoid;

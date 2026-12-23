import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** Point of a loft's loop with its derivatives by station and phase. */
export interface ILoftLoopCurve {
  /** Point, millimetres. */
  p: AutoMovieVector2Tuple;

  /** First derivative by station. */
  s: AutoMovieVector2Tuple;

  /** First derivative by phase. */
  t: AutoMovieVector2Tuple;

  /** Second derivative by station. */
  ss: AutoMovieVector2Tuple;

  /** Mixed derivative. */
  st: AutoMovieVector2Tuple;

  /** Second derivative by phase. */
  tt: AutoMovieVector2Tuple;
}

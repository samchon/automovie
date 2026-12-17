import type { IAutoMovieEnvironmentOutlinePolygon } from "./IAutoMovieEnvironmentOutlinePolygon";
import type { IAutoMovieEnvironmentOutlineRectangle } from "./IAutoMovieEnvironmentOutlineRectangle";

/** An area on a plan. */
export type IAutoMovieEnvironmentOutline =
  | IAutoMovieEnvironmentOutlineRectangle
  | IAutoMovieEnvironmentOutlinePolygon;

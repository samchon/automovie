import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Constant axial focus. */
export interface IAutoMovieShotDistance {
  readonly type: "distance";
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Depth along the camera's forward axis in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly metres: number;
}

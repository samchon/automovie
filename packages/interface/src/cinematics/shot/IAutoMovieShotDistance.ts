import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Constant axial focus. Blender DNA_camera_types.h:177–189. */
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

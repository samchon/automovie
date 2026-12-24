import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "../../geometry";

/** One region fit. Godot 7c97c297793c camera_3d.cpp:410–431 supplies the ray. */
export interface IAutoMovieShotSingle {
  readonly type: "single";
  readonly location?: IAutoMovieCompilerLocation;
  readonly region: string;
  /** Screen target in the unit picture, right and down from top left. */
  readonly point: IAutoMovieVector2;
  /** World unit direction from the region toward the camera. */
  readonly bearing: IAutoMovieVector3;
  /** World guide for the picture's upright, not along the bearing. Omitted, +Y. */
  readonly up?: IAutoMovieVector3;
  /**
   * Desired upper edge, measured down the picture.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly top: number;
  /**
   * Desired lower edge, strictly below top.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly bottom: number;
}

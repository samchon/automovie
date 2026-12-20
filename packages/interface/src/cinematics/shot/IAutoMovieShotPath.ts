import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieMotionSpatialPath } from "../../motion";

/**
 * Dolly path. Blender a9adc6870907 constraint.cc:1525–1651.
 *
 * Camera −Z follows the tangent and +Y follows the path up axis.
 */
export interface IAutoMovieShotPath {
  readonly type: "path";
  readonly location: IAutoMovieCompilerLocation;
  /** World metres, with tilt around the forward tangent. */
  readonly path: IAutoMovieMotionSpatialPath;

  /**
   * Increasing shot times covering every requested instant. Distance is
   * linear between keys. Extrapolation and out-of-path distances refuse.
   *
   * @minItems 2
   */
  readonly keys: readonly IAutoMovieShotPath.IKey[];
}

/** Path coordinates on the shot clock. */
export namespace IAutoMovieShotPath {
  /** Godot 7c97c297793c curve.cpp:1927–1962. */
  export interface IKey {
    readonly location: IAutoMovieCompilerLocation;
    /**
     * Shot-local seconds.
     *
     * @minimum 0
     */
    readonly seconds: number;
    /**
     * Arc length from the start in metres.
     *
     * @minimum 0
     */
    readonly distance: number;
  }
}

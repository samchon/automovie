import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieQuaternion } from "../../geometry";
import type { IAutoMovieMotionSpatialPath } from "../../motion";
import type { IAutoMovieShotEasing } from "./IAutoMovieShotEasing";

/**
 * Dolly path. Blender a9adc6870907 constraint.cc:1525–1651.
 *
 * With no rotation, camera −Z follows the tangent and +Y the path up axis.
 */
export interface IAutoMovieShotPath {
  readonly type: "path";
  readonly location?: IAutoMovieCompilerLocation;
  /** World metres, with tilt around the forward tangent. */
  readonly path: IAutoMovieMotionSpatialPath;
  /** Fixed world rotation independent of the path, e.g. a lateral truck. */
  readonly rotation?: IAutoMovieQuaternion;

  /**
   * Increasing shot times. Out-of-path distances refuse.
   *
   * @minItems 2
   */
  readonly keys: readonly IAutoMovieShotPath.IKey[];

  /**
   * At an instant before the first or after the last key, `hold` rests at that
   * key and `refuse` gives no camera. Omitted, `refuse`.
   */
  readonly outside?: "hold" | "refuse";
}

/** Path coordinates on the shot clock. */
export namespace IAutoMovieShotPath {
  /** Godot 7c97c297793c curve.cpp:1927–1962. */
  export interface IKey {
    readonly location?: IAutoMovieCompilerLocation;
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
    /** How the distance goes from this key to the next. Omitted, `linear`. */
    readonly easing?: IAutoMovieShotEasing;
  }
}

import type { IAutoMovieCompilerLocation } from "../../compiler";

/**
 * Rectilinear camera looking along local −Z with +Y up.
 *
 * OpenUSD ab07024aeea8 camera.cpp:309–337.
 */
export interface IAutoMovieShotLens {
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Focal length in millimetres.
   *
   * @exclusiveMinimum 0
   */
  readonly focalLength: number;
  /**
   * Active sensor width in millimetres.
   *
   * @exclusiveMinimum 0
   */
  readonly sensorWidth: number;
  /**
   * Active sensor height in millimetres.
   *
   * @exclusiveMinimum 0
   */
  readonly sensorHeight: number;
  /** Horizontal window offset in millimetres, positive right. */
  readonly shiftX: number;
  /** Vertical window offset in millimetres, positive up. */
  readonly shiftY: number;
  /**
   * Near clip depth in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly near: number;
  /**
   * Far clip depth in metres, strictly beyond near.
   *
   * @exclusiveMinimum 0
   */
  readonly far: number;
}

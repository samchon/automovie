import type { IAutoMovieCompilerLocation } from "../../compiler";

/**
 * Photographic settings.
 *
 * Filament 4955d40315e8 Exposure.cpp:26–47 and
 * Godot 7c97c297793c camera_attributes.cpp:385–405.
 */
export interface IAutoMovieShotExposure {
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Lens f-number.
   *
   * @exclusiveMinimum 0
   */
  readonly aperture: number;
  /**
   * Shutter time in seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly shutter: number;
  /**
   * ISO sensitivity.
   *
   * @exclusiveMinimum 0
   */
  readonly iso: number;
  /**
   * Declared acceptable blur diameter on the sensor in millimetres.
   *
   * @exclusiveMinimum 0
   */
  readonly circleOfConfusion: number;
}

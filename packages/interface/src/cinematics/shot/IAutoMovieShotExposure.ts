import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Photographic exposure settings. */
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

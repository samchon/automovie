import type { IAutoMovieRgb8Image } from "./IAutoMovieRgb8Image";

/**
 * Detached RGB raster at the depth its file stores, with the caller-declared
 * transfer function of its samples.
 *
 * {@link IAutoMovieRgb8Image} is the raster of eight bits alone.
 */
export interface IAutoMovieRgbImage {
  /**
   * Columns in pixels.
   *
   * @type uint
   * @minimum 1
   */
  readonly width: number;

  /**
   * Rows in pixels.
   *
   * @type uint
   * @minimum 1
   */
  readonly height: number;

  /**
   * Sample of full intensity.
   *
   * @type uint
   * @minimum 1
   * @maximum 65535
   */
  readonly maximum: number;

  /**
   * Red, green and blue of each pixel, top row first and left to right, owned by
   * the caller. They have 16 bits when `maximum` is above 255.
   */
  readonly samples: Uint8Array | Uint16Array;

  /** Transfer convention that the caller declared. The samples are as stored. */
  readonly transfer: IAutoMovieRgb8Image["transfer"];
}

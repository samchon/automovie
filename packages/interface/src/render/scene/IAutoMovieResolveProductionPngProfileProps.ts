import type { AutoMovieProductionPngRole } from "./AutoMovieProductionPngRole";
import type { IAutoMovieProductionPngProfile } from "./IAutoMovieProductionPngProfile";

/**
 * What a PNG is for, the size it is drawn at and how its values are stored. A picture of a frame takes the
 * raster of the film; a picture of a sound takes the size its writer was asked
 * to draw.
 */
export interface IAutoMovieResolveProductionPngProfileProps {
  /** What the PNG is for, named in a mismatch error. */
  role: AutoMovieProductionPngRole;

  /**
   * Picture width in pixels.
   *
   * @type int64
   * @minimum 1
   */
  width: number;

  /**
   * Picture height in pixels.
   *
   * @type int64
   * @minimum 1
   */
  height: number;

  /** Bits per channel. Default 8. */
  bitDepth?: IAutoMovieProductionPngProfile["bitDepth"];

  /** Channel layout. Default `rgba`. */
  color?: IAutoMovieProductionPngProfile["color"];

  /** What the color channels mean. Default `srgb`. */
  colorSpace?: IAutoMovieProductionPngProfile["colorSpace"];
}

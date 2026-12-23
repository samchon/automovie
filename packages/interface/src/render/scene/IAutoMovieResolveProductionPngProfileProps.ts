import type { AutoMovieProductionPngRole } from "./AutoMovieProductionPngRole";

/**
 * What a PNG is for and the size it is drawn at. A picture of a frame takes the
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
}

/**
 * One measurement of visible depth a host asks a draw page for: the film
 * picture at `seconds` through the subject's own camera, at the raster.
 *
 * It crosses into the page as JSON, so it holds only plain data.
 */
export interface IAutoMovieDrawDepthCall {
  /** The second measured, in the subject's time. */
  seconds: number;

  /** Raster width in pixels. */
  width: number;

  /** Raster height in pixels. */
  height: number;
}

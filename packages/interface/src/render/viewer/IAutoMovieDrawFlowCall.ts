/**
 * One forward optical flow a host asks a draw page for: from the picture at
 * `seconds` to the picture at `next`, through the subject's own camera, at
 * the raster.
 *
 * It crosses into the page as JSON, so it holds only plain data.
 */
export interface IAutoMovieDrawFlowCall {
  /** The second the flow starts from, in the subject's time. */
  seconds: number;

  /** The second the flow ends at, normally the next output frame's. */
  next: number;

  /** Raster width in pixels. */
  width: number;

  /** Raster height in pixels. */
  height: number;
}

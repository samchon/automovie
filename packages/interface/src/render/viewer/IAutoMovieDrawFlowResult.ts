/**
 * The forward optical flow a draw page measured for an
 * `IAutoMovieDrawFlowCall`.
 */
export interface IAutoMovieDrawFlowResult {
  /** Raster width in pixels. */
  width: number;

  /** Raster height in pixels. */
  height: number;

  /**
   * Base64 of the flow's little-endian float32 pairs, `x` right and `y` down
   * in pixels, one pair per pixel in raster order from the top-left. Both
   * components are `1e10` where the flow is unknown, as
   * `IAutoMovieControlRecordFlow` states it, as the Middlebury
   * format writes it. Empty when the page sent the bytes to a binary
   * endpoint instead.
   */
  pixels: string;
}

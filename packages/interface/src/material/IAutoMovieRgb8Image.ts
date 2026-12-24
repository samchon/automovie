/**
 * Detached RGB8 raster and the caller-declared transfer function of its
 * samples.
 *
 * `AutoMovieIngestPpmImage.decode` neither infers nor converts transfer functions.
 * It fills a raster that is cut short with 0 and says so in its findings.
 * Recovery hosts consume sRGB rasters and attach their own source identity and
 * calibration; this image alone proves neither calibration nor source-byte
 * identity.
 */
export interface IAutoMovieRgb8Image {
  /**
   * Positive safe-integer columns in pixels; width times height is safe.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Positive safe-integer rows in pixels.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /**
   * Caller-owned mutable bytes, top row first and left to right, RGB per pixel
   * with no padding or alpha; length is exactly 3 * width * height.
   */
  rgb8: Uint8Array;

  /**
   * Sample transfer convention supplied by the caller; bytes retain their
   * encoded values, including when declared linear.
   */
  transfer: "srgb" | "bt709" | "linear";
}

/**
 * One admitted stream-zero framemd5 row. AutoMovieRenderDelivery.auditDecodedFrames checks
 * nonnegative safe-integer presentation ticks, positive duration, positive
 * raster byte count and equal decode/presentation timestamps. Adjacent
 * identical image digests are allowed holds.
 */
export interface IAutoMovieDecodedFrame {
  /** Decoder stream index. */
  stream: number;

  /** Presentation timestamp, time-base ticks. */
  pts: number;

  /** Presentation duration, time-base ticks. */
  duration: number;

  /**
   * Lowercase MD5 of the decoded image bytes.
   *
   * @pattern ^[0-9a-f]{32}$
   */
  md5: string;
}

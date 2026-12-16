/** One requested raster and either its live upload or its completed bytes. */
export interface IFrameTransfer {
  /**
   * Exact byte length requested by the draw session.
   *
   * @minimum 1
   */
  readonly length: number;
  cancel?: () => void;
  bytes?: Uint8Array;
}

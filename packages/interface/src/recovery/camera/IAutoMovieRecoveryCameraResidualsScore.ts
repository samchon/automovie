/** Callable inclusive scoring of finite absolute pixel residuals. */

export namespace IAutoMovieRecoveryCameraResidualsScore {
  /** Result of the operation: Require a finite positive threshold in pixels. */
  export interface IResult {
    /**
     * Indices of finite residuals within the inclusive threshold, in original
     * order.
     */
    indices: number[];
    /**
     * Median accepted residual magnitude in pixels, or null when support is
     * empty.
     */
    medianPx: number | null;
    /**
     * Linearly interpolated 90th percentile of accepted magnitudes in pixels,
     * or null when support is empty.
     */
    p90Px: number | null;
  }
}

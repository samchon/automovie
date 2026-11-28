/** Callable construction of a supplied pinhole chart and its analytic inverse. */

export namespace IAutoMovieRecoveryCameraChartCreation {
  /**
   * Result of the operation: Form the row-major pinhole matrix from the given
   * focal lengths, skew and principal point.
   */
  export interface IResult {
    /**
     * Row-major 3 by 3 pinhole matrix mapping normalized camera coordinates to
     * resident pixel-center coordinates.
     */
    matrix: number[];
    /**
     * Analytic row-major inverse mapping homogeneous resident pixel centers to
     * calibrated camera rays.
     */
    inverse: number[];
  }
}

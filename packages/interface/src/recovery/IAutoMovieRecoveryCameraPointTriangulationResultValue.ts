/** The `IResult`. */
export interface IAutoMovieRecoveryCameraPointTriangulationResultValue {
  /**
   * Dehomogenized [X, Y, Z] in first-camera axes and the supplied translation
   * scale.
   */
  point: [number, number, number];

  /** Signed first-camera Z in the supplied translation scale. */
  firstDepth: number;

  /** Signed second-camera Z in the supplied translation scale. */
  secondDepth: number;

  /** True when both signed camera depths are positive. */
  positiveDepth: boolean;

  /**
   * Measured angle between the calibrated rays in the first camera
   * coordinates, in radians.
   */
  parallaxRadians: number;

  /**
   * Euclidean pixel residual of the returned point in the original first
   * image.
   */
  firstReprojectionPx: number;

  /**
   * Euclidean pixel residual of the returned point in the original second
   * image.
   */
  secondReprojectionPx: number;
}

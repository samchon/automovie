/** Callable signed Sampson residuals and analytic five-parameter pose Jacobian. */

export namespace IAutoMovieRecoveryPoseResidualsLinearize {
  /**
   * Result of the operation: Use equal-length original pixel pairs and a pose
   * model with five fundamental-matrix derivatives.
   */
  export interface IResult {
    /** Signed Sampson residuals in pixels, in correspondence order. */
    residuals: number[];
    /**
     * One derivative row per correspondence, with five columns in model tangent
     * order.
     */
    jacobian: number[][];
  }
}

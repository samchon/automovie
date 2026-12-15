import type {
  IAutoMovieRecoveryCameraPoseRefinement,
  IAutoMovieRecoveryCameraResidualsScore,
} from "../..";

/**
 * Callable local refinement and inlier stabilization for a calibrated epipolar
 * model.
 */

export namespace IAutoMovieRecoveryEpipolarModelRefinement {
  /**
   * Result of the operation: Refine the pose on the current fixed support and
   * score signed Sampson residuals for all tentative pairs.
   */
  export interface IResult {
    /** Current calibrated row-major pixel fundamental matrix. */
    matrix: number[];

    /** Latest measured support ordinals and accepted pixel residual statistics. */
    score: IAutoMovieRecoveryCameraResidualsScore.IResult;

    /** Completed fixed-subset optimizer reports in execution order. */
    fits: IAutoMovieRecoveryCameraPoseRefinement.IResult[];

    /** True when a converged fixed-subset fit leaves the same support indices. */
    converged: boolean;

    /**
     * Observed optimization, support or refit-cap refusal, or null after
     * stabilization.
     */
    refusal:
      | "optimizer-termination"
      | "inlier-refit-budget"
      | "insufficient-refined-support"
      | null;
  }
}

import type {
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryEpipolarModelRefinement,
} from "../..";

/**
 * Callable bounded search and final refit for calibrated epipolar
 * correspondence evidence.
 */

export namespace IAutoMovieRecoveryEpipolarConsensusFitting {
  /**
   * Result of the operation: Draw deterministic distinct eight-point proposals,
   * project each surviving model into essential space, and score finite signed
   * Sampson support.
   */
  export interface IResult {
    /**
     * Current calibrated row-major pixel fundamental matrix, or null without a
     * usable candidate.
     */
    matrix: number[] | null;

    /**
     * Current original-order support indices and finite pixel residual
     * statistics.
     */
    score: IAutoMovieRecoveryCameraResidualsScore.IResult;

    /** Completed proposal draws, including recognized numerical refusals. */
    trials: number;

    /**
     * Ideal conditional trial target at the final support or null when a finite
     * target is unavailable.
     */
    requiredTrialsAtFinalSupport: number | null;

    /**
     * Whether proposal count met both the configured floor and final support
     * target.
     */
    conditionalTrialTargetMet: boolean;

    /** Numerically refused raw proposal fits. */
    numericalRefusals: number;

    /** Eligible proposals entering a bounded local refinement. */
    localRefinements: number;

    /**
     * Unfinished or numerically refused local refits and recognized numerical
     * exceptions from final re-estimation.
     */
    localRefinementRefusals: number;

    /** Final-support refit attempts, separate from proposal draws. */
    finalReestimations: number;

    /** Last available final-support refinement report, or null. */
    finalRefinement: IAutoMovieRecoveryEpipolarModelRefinement.IResult | null;
  }
}

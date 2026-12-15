import type {
  AutoMovieRecoveryCurveData,
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryTensorFamiliesInput,
} from "../..";

/**
 * Callable source-independent reconstruction from saved curve and domain
 * coefficients.
 */

export namespace IAutoMovieReconstructRecovery {
  /** Controls of one reconstruction call. */
  export interface IOptions {
    /**
     * Collect available execution timing observations when true. Omission
     * leaves timing disabled.
     */
    observeWork?: boolean;

    /**
     * Previously realized analytic result to reuse for this reconstruction
     * call.
     */
    analytic?: IAutoMovieRecoveryAnalyticRealization;
  }

  /**
   * A saved cubic bundle to reconstruct: Bernstein tensor families, or the same
   * bundle in Hermite form, converted with its saved phase widths.
   */
  export type IModelInput =
    | IAutoMovieRecoveryTensorFamiliesInput
    | AutoMovieRecoveryCurveData<
        IAutoMovieRecoveryTensorFamiliesInput,
        "hermite"
      >;
}

import type {
  AutoMovieRecoveryCurveData,
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryTensorFamiliesInput,
} from "..";

/**
 * Callable source-independent reconstruction from saved curve and domain
 * coefficients.
 */

export namespace IAutoMovieReconstructRecovery {
  export type IOptions = {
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
  };

  export type ModelInput =
    | IAutoMovieRecoveryTensorFamiliesInput
    | AutoMovieRecoveryCurveData<
        IAutoMovieRecoveryTensorFamiliesInput,
        "hermite"
      >;
}

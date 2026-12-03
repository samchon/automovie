import type { IAutoMovieRecoverySlabs } from "..";

/** The success variant of `IResult`. */
export interface IAutoMovieRecoverySavedSectionCutsBindingResultBound {
  /** Successful exact raw-cut comparison. */
  success: true;
  /**
   * Bound station observation with fresh exact face provenance and retained
   * publication metadata.
   */
  value: IAutoMovieRecoverySlabs["sections"][number];
}

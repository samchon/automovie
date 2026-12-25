/**
 * Configuration for a caller-owned DAQP incremental rank-1 `L D L^T` active-set
 * Gram factorization workspace.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): the options and their defaults,
 * `include/constants.h:34,63-66`, `src/factorization.c:19-159` at 23adf78c95 (MIT)
 */
export interface IIncrementalLdlOptions {
  /** Primal variable dimension `n` (length of each active constraint row). */
  readonly maxDimension: number;

  /**
   * Maximum number of simultaneously active rows. Defaults to
   * `maxDimension + 1` (allowing one singular/soft row beyond full rank).
   */
  readonly maxActive?: number;

  /**
   * Pivot singularity threshold (`DAQP_DEFAULT_SING_TOL = 3.7e-11`).
   */
  readonly singularTolerance?: number;

  /**
   * Pivot refinement trigger gain (`DAQP_PIVOT_REFINE_GAIN = 100`).
   */
  readonly pivotRefineGain?: number;

  /**
   * Residual decrease factor classifying a refined pivot as singular
   * (`DAQP_PIVOT_REFINE_DECREASE = 0.1`).
   */
  readonly pivotRefineDecrease?: number;
}

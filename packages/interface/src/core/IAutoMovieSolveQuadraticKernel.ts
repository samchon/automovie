/** Input and result of the interior-point quadratic-program kernel. */
export namespace IAutoMovieSolveQuadraticKernel {
  /**
   * One interval CSC problem for the interior-point kernel: minimize
   * 1/2 x^T P x + q^T x subject to lower <= A x <= upper.
   *
   * The public adapter admits it first. The kernel ignores `initial` and
   * always starts a cold solve.
   */
  export interface IInput {
    /**
     * Diagonal P coefficients of the convex objective 1/2_xᵀ_P_x + qᵀ_x; the
     * public adapter admits nonnegative coefficients.
     */
    diagonal: readonly number[];
    /**
     * Finite linear objective vector q, with the same variable count as
     * diagonal.
     */
    linear: readonly number[];
    /**
     * Compressed sparse column offsets for A, length variable-count plus one;
     * final offset equals the coefficient count.
     */
    columns: readonly number[];
    /**
     * Zero-based constraint row ordinal for each CSC coefficient, aligned with
     * values.
     */
    rowIndices: readonly number[];
    /**
     * Finite CSC coefficients of A in the caller's numerical scaling, aligned
     * with rowIndices.
     */
    values: readonly number[];
    /**
     * Lower bound for each original interval row; negative infinity represents
     * an absent lower side.
     */
    lower: readonly number[];
    /**
     * Upper bound for each original interval row; positive infinity represents
     * an absent upper side, and equal finite bounds form an equality.
     */
    upper: readonly number[];
    /** Optional starting vector; the kernel ignores it. */
    initial?: readonly number[];
  }

  /**
   * The kernel's status, solution and residuals for one admitted interval CSC
   * problem.
   *
   * The kernel expands the problem to an equivalent conic form, equilibrates it
   * reversibly and runs a cold homogeneous interior-point solve. It keeps no
   * state between calls.
   *
   * Only status 1 means full convergence. Zero variables return a negative
   * status with unavailable diagnostics as NaN. Never accept the vectors of an
   * unsuccessful solve as geometry.
   */
  export interface IResult {
    /**
     * 1 full convergence; 2/3 primal/dual infeasibility; 4 almost solved; 5/6
     * reduced-accuracy infeasibility; 7 iteration limit; 9 numerical refusal;
     * 10 insufficient progress; -1 empty-variable API refusal.
     */
    status: number;
    /**
     * Interior-point iterations performed, zero for empty-variable refusal;
     * this is work performed rather than a convergence certificate.
     */
    iterations: number;
    /**
     * Normalized primal feasibility residual in original problem scaling; NaN
     * when setup cannot provide a measurement.
     */
    primalResidual: number;
    /**
     * Normalized dual stationarity residual in original problem scaling; NaN
     * when setup cannot provide a measurement.
     */
    dualResidual: number;
    /**
     * Reported primal objective in the caller's objective units; unavailable or
     * infeasible-result costs may be NaN.
     */
    objective: number;
    /**
     * Reported dual objective in the caller's objective units; unavailable or
     * infeasible-result costs may be NaN.
     */
    dualObjective: number;
    /**
     * Copied variable vector in original variable order and scaling; only
     * status 1 admits it as a converged solution.
     */
    primal: number[];
    /**
     * Copied multipliers in original interval-row order after recombining
     * expanded cone rows; failure vectors must not be interpreted as admitted
     * geometry.
     */
    dual: number[];
  }
}

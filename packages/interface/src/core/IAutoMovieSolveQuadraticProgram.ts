import type { IAutoMovieQuadraticRow } from "./IAutoMovieQuadraticRow";
import type { IAutoMovieSolveQuadraticKernel } from "./IAutoMovieSolveQuadraticKernel";

/**
 * Sparse diagonal objectives and original-coordinate diagnostics for solving
 * and refinement.
 */
export namespace IAutoMovieSolveQuadraticProgram {
  /**
   * Borrowed program minimizing 0.5*sum(diagonal[i]*x[i]^2)+sum(linear[i]*x[i])
   * under inclusive sparse row bounds. Coefficient units follow the caller's
   * variable, objective and row units; no geometric conversion occurs.
   *
   * AdmitAutoMovieQuadraticProgram requires 1..2^31-1 variables and at most
   * 2^31-1 rows, complete aligned vectors, nonnegative diagonal, unique
   * resident row indices, ordered bounds and scalars with magnitude below 1e30.
   * Container shape and allocatable aggregate storage remain caller/host
   * premises. Admission does not establish feasibility or convergence.
   */
  export interface IInput {
    /**
     * Nonnegative diagonal P of the objective, one coefficient per variable;
     * zero is allowed.
     */
    diagonal: readonly number[];

    /**
     * Linear q coefficients with the same variable order and length as
     * diagonal.
     */
    linear: readonly number[];

    /**
     * Inclusive sparse bounds on A*x in caller-defined row units; an empty list
     * means no row constraints.
     */
    rows: readonly IAutoMovieQuadraticRow[];

    /**
     * Optional complete variable vector admitted like linear. The current
     * kernel ignores it and starts cold; omission never reuses a previous
     * solution.
     */
    initial?: readonly number[];
  }

  /**
   * Kernel status, copied primal and dual arrays, and unnormalized residuals of
   * the original problem.
   *
   * Only status 1 means full convergence. Other statuses and unavailable or
   * nonfinite diagnostics stay observable. Callers choose tolerances in their
   * own units and verify geometry after later transforms.
   */
  export interface IResult extends IAutoMovieSolveQuadraticKernel.IResult {
    /**
     * Largest excess of A*x below a lower bound or above an upper bound, or
     * zero. The caller makes row units comparable. A failed solve may give a
     * nonfinite value.
     */
    maximumViolation: number;

    /**
     * Largest absolute component of P*x + q + A^T*y in objective-gradient
     * units, without normalization or an acceptance threshold.
     */
    stationarityResidual: number;
  }
}

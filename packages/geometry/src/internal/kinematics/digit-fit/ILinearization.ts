/*
 * Quantities fixed by one accepted iterate, independent of damping retries.
 */
export interface ILinearization {
  /**
   * Existing primary reach tolerance, metres, at this exact x/Jacobian.
   */
  met: number;

  /** Optional caller convergence override, in variable units. */
  convergenceStep: number | null;

  /**
   * Whether the primary and all inequalities are served under tolerance.
   */
  served: boolean;

  primarySquared: number;
  inequalitySquared: number;
  secondarySquared: number;
  maxInequalityViolation: number;
  maxProjectedGradient: number;

  /** Active inequality row indices included in the effective primary solve. */
  activeInequalities: number[];

  /** Effective primary residual `[...r1, ...activeInequalities]` for model change. */
  effectivePrimary: number[];

  /** Effective primary Jacobian rows corresponding to `effectivePrimary`. */
  effectiveJacobian: number[][];

  /**
   * Active-set complement, in the original variable order.
   */
  free: number[];

  /** Coordinate indices of the reduced secondary system. */
  local: number[];

  /**
   * Each variable's place in the complement, -1 outside it.
   */
  places: number[];

  /**
   * Primary normal matrix before adding Marquardt diagonal damping.
   */
  gram: number[][];

  /**
   * Clamped Marquardt diagonal entries `clamp(G[p][p], minDiagonal, maxDiagonal)`.
   */
  diagonal: number[];

  /**
   * Negative primary gradient restricted to those free variables.
   */
  right: number[];

  /**
   * Pure primary (`J1^T J1`) normal matrix without active inequality penalties,
   * used as the SPD quadratic metric for DAQP active-set inequality QP steps.
   */
  primaryOnlyGram: number[][];

  /**
   * Clamped Marquardt diagonal entries of `primaryOnlyGram`.
   */
  primaryOnlyDiagonal: number[];

  /**
   * Negative pure primary gradient (`-J1^T r1`) restricted to free variables.
   */
  primaryOnlyRight: number[];

  /**
   * Secondary Jacobian restricted to the same free variables.
   */
  secondary: number[][];
}

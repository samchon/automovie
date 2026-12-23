/** Explicit request for the feasible joint method. */
export interface IAutoMovieRecoveryFeasibleJointOptions {
  /** Maximum pairwise transfers of the convex solve for one direction. */
  maxDirectionIterations: number;

  /**
   * Select SQP mixing/curvature and same-base qualified full/half cost
   * comparison; original KKT and the actual trial horizon still apply.
   */
  sqpAcceleration?: boolean;

  /**
   * Independently select fit-local accepted-agreement damping, starting at 1e-3
   * and changing only the next existing model; false or absent retains fixed
   * damping.
   */
  adaptiveRegularization?: boolean;

  /**
   * Select a lagged fixed-untilted-dual local curvature
   * metric after the first GN model; true requires sqpAcceleration. Absence
   * preserves the current metric policy.
   */
  laggedLagrangianMetric?: boolean;
}

/** A caller's state fitted within its limits. */
export interface IAutoMovieRecoveryLimitedFit<State> {
  /** Last accepted state, strictly within every limit. */
  readonly state: State;

  /** Whether the fit reached a local minimum within its limits. */
  readonly converged: boolean;

  /** Why the last stage ended. `gradient`, `step` and `cost` are convergence. */
  readonly termination: "gradient" | "step" | "cost" | "iteration-budget" | "stalled";

  /**
   * Trials over all stages.
   *
   * @minimum 0
   */
  readonly iterations: number;

  /**
   * Trials that lowered the cost of their stage.
   *
   * @minimum 0
   */
  readonly acceptedSteps: number;

  /**
   * Half the sum of the squared residuals.
   *
   * @minimum 0
   */
  readonly objective: number;

  /**
   * How far the objective can lie above its minimum within the limits. Holds
   * for a problem that is convex near the result.
   *
   * @minimum 0
   */
  readonly gap: number;

  /** The value of each limit at the state. A value near zero is a limit that holds the fit back. */
  readonly limits: readonly number[];
}

/** Where a constrained descent ended. */
export interface IConstrainedOutcome {
  /**
   * `solved`: every row holds within the tolerance. `infeasible`: the violation
   * itself is stationary, so no small change removes it. `undecided`: the
   * trials ran out first.
   */
  readonly termination: "solved" | "infeasible" | "undecided";
  readonly point: Float64Array;
  /** The largest violation, in row scales. */
  readonly violation: number;
  /** The force of each group's rows at the end. A zero row does not matter. */
  readonly forces: readonly Float64Array[];
  readonly trials: number;
}

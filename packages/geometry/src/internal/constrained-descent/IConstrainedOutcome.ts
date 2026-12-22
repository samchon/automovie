import type { IConstrainedStart } from "./IConstrainedStart";

/** Where a constrained descent ended. */
export interface IConstrainedOutcome {
  /**
   * `solved`: every row holds within the tolerance. `infeasible`: the violation
   * itself is stationary under the rows that hold, so no small change removes
   * it. `undecided`: the trials or the penalty ran out first.
   */
  readonly termination: "solved" | "infeasible" | "undecided";
  readonly point: Float64Array;
  /** The largest violation, in row scales. */
  readonly violation: number;
  /**
   * What the next descent goes on from. A row pushes with its force and with its
   * penalty times its value, an inequality only while that sum is positive.
   */
  readonly held: readonly IConstrainedStart.IHeld[];
  readonly trials: number;
}

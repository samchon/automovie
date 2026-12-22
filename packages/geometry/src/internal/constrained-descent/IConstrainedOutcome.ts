import type { IConstrainedStart } from "./IConstrainedStart";

/** Where a constrained descent ended. */
export interface IConstrainedOutcome {
  /**
   * `solved`: every row holds within the tolerance. `infeasible`: the violation
   * itself is stationary under the rows that hold, so no small change removes
   * it. Where every row is straight, no change does. `undecided`: the steps or
   * the penalty ran out first.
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
  /** The points that the problem was read at to judge a step. */
  readonly trials: number;
  /** The Newton steps taken. One trial takes one for each turn of its active rows. */
  readonly steps: number;
}

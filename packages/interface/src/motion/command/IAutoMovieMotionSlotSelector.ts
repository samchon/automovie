/** Select a branch from an earlier result in this definition. */
export interface IAutoMovieMotionSlotSelector {
  /**
   * `positive` tests a scalar against zero and selects `positive` or
   * `nonpositive`. Both signed zeros are nonpositive. `outcome` selects
   * `accepted` or `refused` from a native preparation result, including one
   * with a retained preview. `contact` selects `hit`, `miss` or `refused`
   * on a flight impact query. A rejected query never counts as a miss.
   */
  readonly type: "positive" | "outcome" | "contact";

  /** Id of the earlier command producing the tested value. */
  readonly slot: string;
}

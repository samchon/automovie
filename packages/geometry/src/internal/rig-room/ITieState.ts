/** What a tie between coordinates remembers from one instant to the next, as plain data. */
export interface ITieState {
  /** Whether it binds. */
  readonly engaged: boolean;

  /** Slack from which it counts, which is the one that it found when it engaged, or 0. */
  readonly at: number;

  /**
   * How far a tie that goes one way has come, counted from `at`, or `null` for one that goes
   * both ways or does not bind.
   */
  readonly caught: number | null;
}

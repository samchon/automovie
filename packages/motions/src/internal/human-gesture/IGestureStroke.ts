/** How often a gesture repeats and how long one repetition takes. */
export interface IGestureStroke {
  /** Repetitions when the action states none. */
  count: number;

  /** Seconds of one repetition. */
  seconds: number;
}

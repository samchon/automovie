/** An instant within one occurrence of an action. */
export interface IAutoMovieMotionActionCue {
  readonly type: "instant";
  readonly performer: string;
  readonly anchor: string;
  /** Nested program calls from the action down to the occurrence. None when absent. */
  readonly calls?: readonly string[];
  /** One selector for each repetition around the occurrence, outermost first. None when absent. */
  readonly iterations?: readonly ("first" | "last" | number)[];
  /** Null selects the decisive instant or, if absent, the entry. Missing explicit names refuse. */
  readonly name: string | null;
  /** Signed film seconds after the selected occurrence. Omission means no offset. */
  readonly offset?: number;
}

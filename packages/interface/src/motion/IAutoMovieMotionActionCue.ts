/** A named instant within one occurrence of an action. */
export interface IAutoMovieMotionActionCue {
  readonly type: "instant";
  readonly performer: string;
  readonly anchor: string;
  readonly calls: readonly string[];
  readonly iterations: readonly ("first" | "last" | number)[];
  readonly name: string;
  /** Signed film seconds after the selected occurrence. Omission means no offset. */
  readonly offset?: number;
}

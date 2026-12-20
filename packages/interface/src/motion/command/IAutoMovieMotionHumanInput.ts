/** Resolve entry state from one placed performer at the action's start. */
export interface IAutoMovieMotionHumanInput {
  /** The input category. */
  readonly type: "human";

  /** Name in the binding environment. */
  readonly name: string;

  /** Stable performer id in this performance. */
  readonly performer: string;
}

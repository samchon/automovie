import type { IAutoMovieMotionHumanBinding } from "./IAutoMovieMotionHumanBinding";

/** Resolve entry state from one placed performer at the action's start. */
export interface IAutoMovieMotionHumanInput {
  /** The input category. */
  readonly type: "human";

  /** Name in the binding environment. */
  readonly name: string;

  /** Stable performer id in this performance. */
  readonly performer: string;

  /** Optional authored operands and phase declarations. Outcomes remain internal. */
  readonly binding?: Pick<
    IAutoMovieMotionHumanBinding<string, string>,
    "operands" | "groups" | "timing" | "lengths" | "yields" | "baseDefaults"
  >;
}

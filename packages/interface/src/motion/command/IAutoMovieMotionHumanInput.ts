import type { IAutoMovieMotionHumanBinding } from "./IAutoMovieMotionHumanBinding";

/**
 * Resolve entry state from one placed performer at the action's start.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanInput {
  /** The input category. */
  readonly type: "human";

  /** Name in the binding environment. */
  readonly name: string;

  /** Stable performer id in this performance. */
  readonly performer: string;

  /** Optional authored operands and phase declarations. Outcomes remain internal. */
  readonly binding?: IAutoMovieMotionHumanBinding<string, string>;
}

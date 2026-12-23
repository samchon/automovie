import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Admit standing or airborne entry unless a carrier supplies the support.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartEnteredStanding {
  /** The operation that produces the part. */
  readonly type: "enteredStanding";

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: IAutoMovieMotionHumanBase.IEntry;
}

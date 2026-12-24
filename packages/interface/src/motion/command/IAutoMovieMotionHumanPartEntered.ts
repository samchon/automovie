import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Support from the entered posture.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartEntered {
  /** The operation that produces the part. */
  readonly type: "entered";

  /** Republish the previously admitted resting posture on this entry. */
  readonly bindEnds?: true;

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: IAutoMovieMotionHumanBase.IEntry;
}

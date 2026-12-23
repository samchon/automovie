import type { IAutoMovieMotionHumanForce } from "../human/contact/IAutoMovieMotionHumanForce";

/**
 * Answer the forces on the body: resist them, or be drawn and thrown.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartAnswerForce<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "answerForce";

  /** The window, the stated outcome and the thrower's fulcrum. */
  readonly props: IAutoMovieMotionHumanForce.IRespond<Instant>;
}

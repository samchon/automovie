import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Prepare a supported descent to a lying posture.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartLieDown<
  Instant extends string = string,
> {
  /** Bind the native operation when this instruction is reached. */
  readonly type: "lieDown";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ILieDown<Instant>, "phases">;
}

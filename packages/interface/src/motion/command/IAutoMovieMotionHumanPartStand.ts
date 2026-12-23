import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Prepare a standing base with its sway and carrier.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStand<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "stand";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IStand<Instant>, "phases">;
}

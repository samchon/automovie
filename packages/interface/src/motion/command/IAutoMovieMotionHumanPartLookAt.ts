import type { IAutoMovieMotionHumanLook } from "../human/authoring/IAutoMovieMotionHumanLook";

/**
 * Aim the gaze at a reached target.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartLookAt<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "lookAt";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanLook.IAt<Instant>, "phases">;
}

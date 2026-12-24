import type { IAutoMovieMotionHumanLook } from "../human/authoring/IAutoMovieMotionHumanLook";

/**
 * Tilt the head over its own interval after any preceding gaze preparation.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartLookTilt<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "lookTilt";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanLook.ITilt<Instant>, "phases">;
}

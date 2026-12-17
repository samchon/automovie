import type { IAutoMovieMotionHumanLook } from "../human/authoring/IAutoMovieMotionHumanLook";

/** Tilt the head over its own interval after any preceding gaze preparation. */
export interface IAutoMovieMotionHumanPartLookTilt<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "lookTilt";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanLook.ITilt<Instant>, "phases">;
}

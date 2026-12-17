import type { IAutoMovieMotionHumanLook } from "../human/authoring/IAutoMovieMotionHumanLook";

/** Aim the gaze at a reached target. */
export interface IAutoMovieMotionHumanPartLookAt<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "lookAt";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanLook.IAt<Instant>, "phases">;
}

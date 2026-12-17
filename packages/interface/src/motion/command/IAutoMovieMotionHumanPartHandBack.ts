import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/** Rest the back of an open hand on a body site. */
export interface IAutoMovieMotionHumanPartHandBack<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "handBack";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.IHandBack<Instant>, "phases">;
}

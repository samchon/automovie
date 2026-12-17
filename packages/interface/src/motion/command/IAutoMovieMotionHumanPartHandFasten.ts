import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/** Close or release a fastener with the selected hand. */
export interface IAutoMovieMotionHumanPartHandFasten<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "handFasten";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanHand.IFasten<Instant>, "phases">;
}

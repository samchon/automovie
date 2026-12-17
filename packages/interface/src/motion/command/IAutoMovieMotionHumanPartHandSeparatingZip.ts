import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/** Join or part the ends of a separating zipper. */
export interface IAutoMovieMotionHumanPartHandSeparatingZip<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "handSeparatingZip";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanHand.ISeparatingZip<Instant>, "phases">;
}

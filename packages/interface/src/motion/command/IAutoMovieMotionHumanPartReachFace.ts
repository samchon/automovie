import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Follow a face region with the selected hand. */
export interface IAutoMovieMotionHumanPartReachFace<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "reachFace";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IFace<Instant>, "phases">;
}

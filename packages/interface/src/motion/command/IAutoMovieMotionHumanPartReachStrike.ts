import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Fit an arm through a specified contact instant. */
export interface IAutoMovieMotionHumanPartReachStrike<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "reachStrike";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IStrike<Instant>, "phases">;
}

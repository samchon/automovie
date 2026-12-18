import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Move one leg through its goals. */
export interface IAutoMovieMotionHumanPartReachLeg<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "reachLeg";

  /** The leg, its goals and the instants on the enclosing clock. */
  readonly props: Omit<IAutoMovieMotionHumanReach.ILeg<Instant>, "phases">;
}

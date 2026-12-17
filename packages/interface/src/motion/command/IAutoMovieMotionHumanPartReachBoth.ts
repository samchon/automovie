import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanPhases } from "../human/timing/IAutoMovieMotionHumanPhases";

/** Fit both arms together on the same admitted clock. */
export interface IAutoMovieMotionHumanPartReachBoth<
  Instant extends string = string,
> {
  /** Solve the pair as one reach. */
  readonly type: "reachBoth";

  /** A shorter approach clock when the enclosing motion continues through a hold. */
  readonly clock?: IAutoMovieMotionHumanPhases<Instant>;

  /** Goals for the left and right arms, in that order. */
  readonly props: {
    /** Goals assigned to the left hand. */
    readonly left: Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases">;
    /** Goals assigned to the right hand. */
    readonly right: Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases">;
  };
}

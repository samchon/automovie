import type { IAutoMovieMotionHumanPartReachArm } from "./IAutoMovieMotionHumanPartReachArm";
import type { IAutoMovieMotionHumanPreparedTiming } from "./IAutoMovieMotionHumanPreparedTiming";
import type { IAutoMovieMotionHumanSequenceTiming } from "./IAutoMovieMotionHumanSequenceTiming";

/**
 * Fit both arms together on the same admitted clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartReachBoth<
  Instant extends string = string,
> {
  /** Solve the pair as one reach. */
  readonly type: "reachBoth";

  /** A shorter approach clock when the enclosing motion continues through a hold. */
  readonly clock?: IAutoMovieMotionHumanPreparedTiming | IAutoMovieMotionHumanSequenceTiming<Instant>;

  /** Goals for the left and right arms, in that order. */
  readonly props: IAutoMovieMotionHumanPartReachBoth.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartReachBoth {
  export interface IProps<Instant extends string> {
    /** Goals assigned to the left hand. */
    readonly left: IAutoMovieMotionHumanPartReachArm<Instant>["props"];
    /** Goals assigned to the right hand. */
    readonly right: IAutoMovieMotionHumanPartReachArm<Instant>["props"];
  }
}

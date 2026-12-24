import type { IAutoMovieMotionError } from "../../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../../errors/IAutoMovieResult";
import type { IAutoMovieMotionHumanPerformance } from "./IAutoMovieMotionHumanPerformance";

/**
 * The result of `AutoMovieMotionHumanContinuation` in `@automovie/motions`,
 * which rebuilds a take with a replacement after its leading action groups.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export namespace IAutoMovieMotionHumanContinuation {
  /** The prepared branch or the source take available when validation stopped. */
  export type Outcome = IAutoMovieResult<IResult, IAutoMovieMotionError, IFallback | null>;

  /** Prepared performers on both sides of the continuation boundary. */
  export interface IResult {
    /** Reader that owns the source take before the join. */
    source: IAutoMovieMotionHumanPerformance.IView;

    /** Reader for the replacement from the join onward. */
    branch: IAutoMovieMotionHumanPerformance.IView;

    /** Second of the join on the source take's clock. */
    branchStart: number;
  }

  /** An original take prepared before the replacement was refused. */
  export interface IFallback {
    /** The original reader, still available. */
    source: IAutoMovieMotionHumanPerformance.IView;
    /** A refused replacement has no playable branch. */
    branch: null;
    /** The measured boundary of the requested groups when one was available. */
    branchStart?: number;
  }
}

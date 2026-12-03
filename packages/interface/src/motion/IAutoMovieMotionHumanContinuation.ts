import type { IAutoMovieMotionHumanPerformance } from "./IAutoMovieMotionHumanPerformance";

/**
 * The result of `AutoMovieMotionHumanContinuation` in `@automovie/motions`,
 * which rebuilds a take with a replacement after its leading action groups.
 */
export namespace IAutoMovieMotionHumanContinuation {
  /** Prepared performers on both sides of the continuation boundary. */
  export interface IResult {
    /** Reader that owns the source take before the join. */
    source: IAutoMovieMotionHumanPerformance.IView;

    /** Reader for the replacement from the join onward. */
    branch: IAutoMovieMotionHumanPerformance.IView;

    /** Second of the join on the source take's clock. */
    branchStart: number;
  }
}

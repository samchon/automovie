import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieJudgement,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";

/** Tell when a predicate is true in a motion. */
export namespace AutoMovieKinematicsConditionJudging {
  /** What is asked. */
  export interface IProps extends Pick<AutoMovieKinematicsMotionMeasuring.IProps, "staging" | "schedule" | "motion" | "side"> {
    /**
     * A condition, or an instant that is the first moment of a predicate: its number
     * in the staging, or one that was resolved against it afterwards.
     */
    readonly statement: number | IAutoMovieResolvedStatement;

    /** Seconds to answer for, inside the time of the motion. */
    readonly interval: IAutoMovieMotionInterval;

    /** Whether to stop at the first second at which it is true. */
    readonly first: boolean;
  }

  /**
   * Judge a predicate over an interval, or find its first true moment.
   *
   * A window is `met` only where a bound proves it or where the measure has none
   * and its samples say so, which the outcome tells apart. An `undecided` or
   * `untested` part of a predicate makes the whole so, unless the other parts
   * decide it alone.
   *
   * The first second is found and not sampled. It is never later than the real one
   * and earlier by the tolerance of time at most, so a short touch is not passed
   * over. When an earlier part of the interval is open, no first second is given.
   *
   * It reads one motion and changes nothing. The cost is that of its measures.
   */
  export function judge(props: IProps): IAutoMovieStagingResult<IAutoMovieJudgement> {
    // @todo Combine the spans of the measures by the predicate and halve the span in
    // which the answer changes. Conditions, choices and events ask it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsConditionJudging.judge", props);
  }
}

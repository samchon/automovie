import type {
  IAutoMovieJudgement,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { judgeCondition } from "../internal/condition-judging/judgeCondition";
import type { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";

/** Tell when a predicate is true in a motion. */
export namespace AutoMovieKinematicsConditionJudging {
  /** What is asked. */
  export interface IProps extends Pick<
    AutoMovieKinematicsMotionMeasuring.IProps,
    "staging" | "schedule" | "motion" | "tracks" | "side"
  > {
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
   * Between the last reading that is false and the first one that is true the second is
   * searched to the tolerance of time, and it is told no later than it is. What comes and
   * goes between two readings of a measure that is read by samples is not found. Where an
   * earlier part of the interval is open, it is the first certain one, and an error of the
   * kind `undecided` names the open part.
   *
   * An interval that leaves the motion is judged where the motion is, with an error of
   * the kind `range`. A statement that asks nothing is `untested` with an error, so a
   * report goes on.
   *
   * It reads one motion and changes nothing. The cost is that of its measures.
   */
  export function judge(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieJudgement, IAutoMovieJudgement> {
    return judgeCondition(props);
  }
}

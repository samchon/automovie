import type { IAutoMovieMotionConditionStanding } from "./IAutoMovieMotionConditionStanding";
import type { IAutoMovieMotionStops } from "./IAutoMovieMotionStops";

/** Require the stop coordinate and all its engaged followers to stand still. */
export interface IAutoMovieMotionConditionAtStop extends Pick<
  IAutoMovieMotionConditionStanding,
  "subject" | "from" | "to"
> {
  readonly type: "at-stop";
  readonly stops: IAutoMovieMotionStops;
  /**
   * Refuse an unknown index. Ignore followers exclusive to other stops.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly stop: number;
}

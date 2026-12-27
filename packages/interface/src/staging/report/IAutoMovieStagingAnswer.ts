import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagingOutcome } from "./IAutoMovieStagingOutcome";
import type { IAutoMovieStagingOutcomeUndecided } from "./IAutoMovieStagingOutcomeUndecided";

/** How far one statement was reached over one interval. */
export interface IAutoMovieStagingAnswer {
  /** Seconds that the outcome speaks of. A single moment has equal ends. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * Which part of the statement: a direction such as `turnY`, a coordinate, a
   * speed or a load. `null` speaks of the whole.
   */
  readonly part: string | null;

  /**
   * Stands where the statement prefers this and lets it give way, such as the wanted seconds
   * of an instant, so that a miss is no fault. Absent for what has to hold.
   */
  readonly wish?: true;

  /** The outcome. */
  readonly outcome: IAutoMovieStagingOutcome;

  /** Local misses without a readable time alongside the reported outcome. */
  readonly hidden?: readonly IAutoMovieStagingOutcomeUndecided[];

  /** The worst second, or `null` when untested or when no absolute witness can be represented. */
  readonly worst: number | null;
}

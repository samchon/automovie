import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagingOutcome } from "./IAutoMovieStagingOutcome";

/** How far one statement was reached over one interval. */
export interface IAutoMovieStagingAnswer {
  /** Seconds that the outcome speaks of. A single moment has equal ends. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * Which part of the statement: a direction such as `turnY`, a coordinate, a
   * speed or a load. `null` speaks of the whole.
   */
  readonly part: string | null;

  /** The outcome. */
  readonly outcome: IAutoMovieStagingOutcome;

  /** The second at which it is worst. `null` for an untested one. */
  readonly worst: number | null;
}

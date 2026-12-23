import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/** A part of the work that stopped at its fixed number of rounds. */
export interface IAutoMovieStagingReportRound {
  /** Which work. */
  readonly work: "momentum" | "duration" | "clearance" | "load" | "refinement";

  /** Seconds concerned. */
  readonly interval: IAutoMovieMotionInterval;

  /** Rounds that were done. */
  readonly rounds: number;

  /** What still changed in the last one. */
  readonly remains: IAutoMovieQuantity;
}

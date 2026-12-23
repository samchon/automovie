import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/** A part of the work that stopped at its fixed number of rounds. */
export interface IAutoMovieStagingReportRound {
  /**
   * Which work. `comfort` means that all wishes are met by a pose that is not yet the
   * easiest one.
   */
  readonly work: "momentum" | "duration" | "clearance" | "load" | "refinement" | "comfort";

  /** Seconds concerned. */
  readonly interval: IAutoMovieMotionInterval;

  /** Rounds that were done. */
  readonly rounds: number;

  /** What still changed in the last one. */
  readonly remains: IAutoMovieQuantity;
}

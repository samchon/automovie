import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/** A part of the work that stopped at its fixed number of rounds. */
export interface IAutoMovieStagingReportRound {
  /**
   * Which work.
   *
   * - `seconds`: durations that follow from distances still changed with the poses.
   * - `duration`: durations were still stretched for a limit of speed or acceleration.
   * - `meeting`: the free second of a contact still moved, because the way to it depends
   *   on the pose there, or bodies still met where the round before had shown no touch.
   * - `momentum`: the movement of the common mass and the poses still changed each other.
   * - `clearance`: ways around something still changed.
   * - `load`: loads still changed what gives way to them.
   * - `refinement`: a miss was left, and more seconds or coordinates could still serve it.
   * - `comfort`: all wishes are met by a pose that is not yet the easiest one.
   */
  readonly work: "seconds" | "duration" | "meeting" | "momentum" | "clearance" | "load" | "refinement" | "comfort";

  /**
   * Ids of the bodies concerned. Rounds are counted for each group of bodies that depend
   * on each other.
   *
   * @minItems 1
   */
  readonly bodies: readonly string[];

  /** Seconds concerned. */
  readonly interval: IAutoMovieMotionInterval;

  /** Rounds that were done. */
  readonly rounds: number;

  /** What still changed in the last one. */
  readonly remains: IAutoMovieQuantity;
}

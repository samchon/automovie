import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/** The `admission` argument of `plantPerformShotStanceFeet`. */
export interface IPlantPerformShotStanceFeetAdmission {
  /**
   * Shot duration in seconds. Support windows must begin within it, and
   * support boundaries after the clip end still check the held terminal root
   * up to it.
   */
  duration: number;

  /**
   * Collector for explicit-support violations: windows that begin after the
   * shot, opening plants off their admitted support and sampled roots off an
   * eligible footprint.
   */
  out: IAutoMovieViolationAppendSink;
}

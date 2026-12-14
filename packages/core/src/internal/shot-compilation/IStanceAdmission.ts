import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/** The shot duration a stance plant admits against, and its violation sink. */
export interface IStanceAdmission {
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

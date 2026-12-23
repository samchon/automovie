import type { IAutoMovieContourLoft64 } from "./IAutoMovieContourLoft64";

/**
 * Section loops to continue by distance: a guess that a caller makes openly
 * where its source declares no continuation, and that it can correct before the
 * loft reads it.
 */
export interface IAutoMovieNearestContourIntervals64 {
  /** Section curves in increasing coordinate, millimetres. */
  sections: readonly IAutoMovieContourLoft64.ISection[];

  /**
   * Declared topology events between adjacent sections. The loops of one event
   * form one group and take no part in the matching.
   */
  events: readonly IAutoMovieContourLoft64.IEvent[];

  /**
   * Points read along each cubic span to measure the distance between two
   * loops.
   *
   * @type uint32
   * @minimum 1
   */
  samples: number;
}

import type { IAutoMovieContourLoft64 } from "./IAutoMovieContourLoft64";

/**
 * Section loops to continue by distance: a guess that a caller makes openly
 * where its source declares no continuation, and that it can correct before the
 * loft reads it.
 *
 * The distance of two loops is defined by their sampled points: the mean
 * distance of the points of each loop from the closed polyline through the
 * points of the other, averaged over both loops. The closest pair is joined
 * first. Distances that rounding cannot tell apart count as equal, and equal
 * pairs keep the order of their loops.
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
   * Points read along each cubic span, at equal steps of its parameter from its
   * start. A shape between two points takes no part in the distance.
   *
   * @type uint32
   * @minimum 1
   */
  samples: number;
}

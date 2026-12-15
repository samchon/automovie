import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

/**
 * One grip candidate along the held support's material span.
 */
export interface IHeldSupportStation {
  /**
   * The grip target at this station.
   */
  grip: IAutoMovieMotionHumanGrasp.ITarget;

  /**
   * The station along the span, as a fraction of its length from the middle.
   */
  station: number;

  /**
   * The oblique wrist tilt tried, degrees.
   */
  tilt: number;

  /**
   * The ordered grip frames shared by every tilt at this station.
   */
  frames: readonly IAutoMovieMotionHumanGrasp.ITarget[];

  /** Whether this tilt completes the station's search. */
  last: boolean;
}

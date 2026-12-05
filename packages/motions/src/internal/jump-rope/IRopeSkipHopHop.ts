import type { IAutoMovieMotionEvent } from "@automovie/interface";

/**
 * The hop's phases, cues and lift.
 */
export interface IRopeSkipHopHop {
  /**
   * The period, seconds.
   */
  duration: number;

  /**
   * The flight, seconds.
   */
  flight: number;

  /**
   * The takeoff, seconds.
   */
  takeoff: number;

  /**
   * The rope passing under the feet at the apex, seconds.
   */
  under: number;

  /**
   * The landing, seconds.
   */
  landed: number;

  /**
   * The rope's cues.
   */
  events: IAutoMovieMotionEvent[];

  /**
   * The root's rise above the stance at a second.
   * Parameter t: Action seconds.
   * Returns: Metres; negative while the legs compress.
   */
  lift(t: number): number;
}

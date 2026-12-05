import type { IAutoMovieMotionEvent } from "@automovie/interface";

/*
 * The handrim stroke's phases.
 */
/**
 * The stroke's instants and cues.
 */
export interface IHumanHandrimStrokePhasesPhases {
  /**
   * The push's end, seconds.
   */
  release: number;

  /**
   * The stroke's own length, seconds.
   */
  end: number;

  /**
   * The `catch` and `release` cues.
   */
  events: IAutoMovieMotionEvent[];
}

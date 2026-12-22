import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A span over which an action or a gaze alternation leads a performer's gaze to one target. */
export interface ILedGaze extends IAutoMovieMotionInterval {
  /**
   * The film second the eyes reach the target, for a look stated by its arrival.
   * Absent: the eyes leave for the target as the span starts.
   */
  readonly arrival?: number;

  /** The other performer whose face the target lies on. Absent: the gaze rests on something else. */
  readonly watched?: string;
}

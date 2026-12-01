import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

/**
 * A moving body's world frame as a pure function of film seconds, prepared
 * once: a hop, a flight, an orbit or a swing from hold to hold.
 */
export interface IAutoMovieEngineMotionPlan {
  /** The film second the motion begins. */
  from: number;

  /** The film second it ends; `Infinity` for a motion that never settles. */
  to: number;

  /** The motion's named instants in time order. */
  instants: readonly IAutoMovieMotionTrajectory.IPlanInstant[];

  /**
   * The body's frame with its rates at a film second.
   *
   * Reads before `from` and after `to` hold the nearer end at rest.
   *
   * @param seconds Film seconds.
   * @returns A fresh sample, world metres and radians per second.
   */
  at: (seconds: number) => IAutoMovieMotionFrameSample;
}

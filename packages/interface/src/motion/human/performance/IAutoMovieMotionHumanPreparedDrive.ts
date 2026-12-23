import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";

/**
 * A prop's articulation moved by a motion.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedDrive {
  /** The prop. */
  prop: string;

  /** Its articulation. */
  articulation: string;

  /** Width-one travel in unwrapped degrees for turns or metres for translations. */
  travel: IAutoMovieMotionHumanPreparedCurve;
}

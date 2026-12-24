/**
 * The wake a hull draws in still deep water on a straight run, over metres
 * from midships with +Z ahead.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionWake {
  /** A moving hull. */
  readonly type: "wake";

  /** Metres per second. */
  readonly speed: number;

  /** The hull's waterline length, metres. */
  readonly length: number;

  /** The bow crest's amplitude, metres. */
  readonly height: number;
}

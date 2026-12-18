/**
 * The wake a hull draws in still deep water on a straight run, over metres
 * from midships with +Z ahead.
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

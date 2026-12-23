import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/**
 * The stored states of one loose part.
 *
 * Between two steps each point follows the cubic through both places and both
 * speeds.
 */
export interface IAutoMovieStagedLoose {
  /** Number of the loose part in the rig. */
  readonly part: number;

  /** Seconds that are stored. */
  readonly interval: IAutoMovieMotionInterval;

  /** Seconds between two steps. */
  readonly step: number;

  /** Number of points. */
  readonly points: number;

  /**
   * For each point its number in the block before, where the part was torn or joined at
   * the begin of this one. Two points may come from one. Absent, the points are the
   * same.
   */
  readonly from?: Int32Array;

  /** Number of the link whose frame the places use, or -1 for the world. */
  readonly link: number;

  /** x, y, z of each point of each step, metres. */
  readonly places: Float32Array;

  /** x, y, z of the speed of each point of each step, metres per second. */
  readonly speeds: Float32Array;

  /** Greatest measured error of the cubic between two steps, metres. */
  readonly error: number;

  /**
   * Greatest depth by which the part still overlaps a solid at a step, metres.
   * 0 where none was found, `null` where it was not tested.
   */
  readonly depth: number | null;
}

import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";

/**
 * Bones circling through shares of their clinical ranges, as a neck or a
 * shoulder rolls.
 *
 * Each cycle starts and ends at no added angle or rate. A bone without a range
 * on an axis does not move on it.
 */
export interface IAutoMovieMotionHumanRepeatOrbit {
  /** The variant's tag. */
  type: "orbit";

  /** The bones that circle together. */
  bones: readonly AutoMovieHumanoidBone[];

  /**
   * The signed share of the flexion range reached at midcycle.
   *
   * @minimum -1
   * @maximum 1
   */
  flexion: number;

  /**
   * The signed share of the abduction range reached three quarters into the
   * cycle, and its opposite at the first quarter.
   *
   * @minimum -1
   * @maximum 1
   */
  abduction: number;
}

import type { IAutoMovieMotionHumanPhasesRanged } from "../timing/IAutoMovieMotionHumanPhasesRanged";

/**
 * A number that each performance misses by a little, such as a throw's release
 * angle.
 *
 * The miss is drawn once for each occurrence and key and never leaves its bound.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanQuantityScattered {
  /** The variant's tag. */
  type: "scattered";

  /** The quantity's key. */
  key: string;

  /** The number aimed at, in the field's own unit. */
  value: number;

  /** The miss's standard deviation, in the same unit, which skill can change. */
  deviation: number | IAutoMovieMotionHumanPhasesRanged;

  /**
   * The largest miss, in the same unit.
   *
   * @minimum 0
   */
  bound: number;
}

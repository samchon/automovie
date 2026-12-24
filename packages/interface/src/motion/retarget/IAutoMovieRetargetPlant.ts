/**
 * Hold a foot at its first source key's world position scaled by rootScale.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieRetargetPlant {
  /** Both skeletons must carry this foot and its upper and lower leg. */
  foot: "leftFoot" | "rightFoot";

  /**
   * Inclusive source clip second. Must equal an authored key time.
   *
   * @minimum 0
   */
  start: number;

  /**
   * Exclusive source clip second after start, at most the clip duration.
   * Omit to hold through the last key.
   *
   * @exclusiveMinimum 0
   */
  release?: number;
}

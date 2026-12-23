/**
 * An arrow, a bolt or a thrown spear: a shaft that flies point first along its
 * velocity and stays in the first thing its tip strikes.
 *
 * Its root is at the tail, its tip along +Y. Its starting rotation gives only
 * its roll about that line, which it keeps.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidShapeShaft {
  /** A flying shaft. */
  readonly type: "shaft";

  /**
   * From the tail to the tip, metres.
   *
   * @minimum 0
   */
  readonly length: number;

  /**
   * How deep the tip goes along its path before the shaft is at rest, metres. It
   * goes no deeper than the whole shaft.
   *
   * @minimum 0
   */
  readonly embed: number;
}

/**
 * Girths of single fingers of one hand, in millimetres, each round the middle of the
 * bone next to the knuckle, where a ring sits. By ISO 8653 the size of a ring is its inner
 * girth in millimetres, so the size of a ring that fits is this number.
 *
 * A finger without its girth has the usual share of the hand's. One with its own is
 * thicker or thinner by the same share over its whole length.
 */
export interface IAutoMovieHumanFingerGirths {
  /**
   *
   * @exclusiveMinimum 0
   */
  thumbGirth?: number;

  /**
   *
   * @exclusiveMinimum 0
   */
  indexFingerGirth?: number;

  /**
   *
   * @exclusiveMinimum 0
   */
  middleFingerGirth?: number;

  /**
   *
   * @exclusiveMinimum 0
   */
  ringFingerGirth?: number;

  /**
   *
   * @exclusiveMinimum 0
   */
  littleFingerGirth?: number;
}

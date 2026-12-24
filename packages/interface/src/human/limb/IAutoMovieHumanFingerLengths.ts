/**
 * Lengths of single fingers of one hand, in millimetres, each from the web at
 * its root to the tip. A finger without its length has the share of the middle
 * finger's that Buryanov and Kotiuk 2010 measured on X-rays of 66 adults. The
 * middle finger's own length follows from the length of the hand.
 */
export interface IAutoMovieHumanFingerLengths {
  /**
   *
   * @exclusiveMinimum 0
   */
  indexFingerLength?: number;

  /**
   *
   * @exclusiveMinimum 0
   */
  ringFingerLength?: number;

  /**
   *
   * @exclusiveMinimum 0
   */
  littleFingerLength?: number;
}

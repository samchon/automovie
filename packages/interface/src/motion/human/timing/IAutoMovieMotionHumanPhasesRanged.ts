import type { IAutoMovieMotionHumanVariation } from "../authoring/IAutoMovieMotionHumanVariation";

/**
 * A cited novice-to-elite range, settled at the performer's skill with their
 * style and the occurrence's scatter. A phase's range is in seconds.
 */
export interface IAutoMovieMotionHumanPhasesRanged
  extends IAutoMovieMotionHumanVariation.IQuantity {
  /** The variant's tag. */
  type: "range";

  /**
   * How many times, or what part of, the settled quantity to take; it may
   * exceed 1. Declarations that name one range key and repeat divide one draw;
   * the whole when absent.
   *
   * @exclusiveMinimum 0
   */
  share?: number;
}

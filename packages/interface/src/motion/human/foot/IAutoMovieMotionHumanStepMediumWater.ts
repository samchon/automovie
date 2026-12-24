import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * Water the body wades through.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanStepMediumWater {
  /** The variant's tag. */
  type: "water";

  /**
   * Depth above the floor, metres, from 0 to the shoulders' height.
   *
   * @minimum 0
   */
  depth: number;

  /** The current, world metres per second; still when absent. */
  current?: IAutoMovieVector3;
}

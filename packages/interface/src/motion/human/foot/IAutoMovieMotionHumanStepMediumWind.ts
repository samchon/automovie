import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * Wind the body leans into.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanStepMediumWind {
  /** The variant's tag. */
  type: "wind";

  /** The air's velocity, world metres per second. */
  velocity: IAutoMovieVector3;
}

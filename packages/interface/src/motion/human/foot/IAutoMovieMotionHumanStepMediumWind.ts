import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** Wind the body leans into. */
export interface IAutoMovieMotionHumanStepMediumWind {
  /** The variant's tag. */
  type: "wind";

  /** The air's velocity, world metres per second. */
  velocity: IAutoMovieVector3;
}

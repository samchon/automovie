import type { IAutoMovieMotionHumanSoftTextile } from "./human/templates/interaction/IAutoMovieMotionHumanSoftTextile";

/** Derive measurements from the prop's declared subject. */
export interface IAutoMovieMotionTextile
  extends Omit<IAutoMovieMotionHumanSoftTextile, "model"> {
  /** A second, precompiled model cannot supply this prop's dimensions. */
  readonly model?: never;
}

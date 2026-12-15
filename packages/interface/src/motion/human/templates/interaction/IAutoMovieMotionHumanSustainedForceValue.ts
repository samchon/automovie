import type { IAutoMovieMotionHumanSustainedForceConstant } from "./IAutoMovieMotionHumanSustainedForceConstant";
import type { IAutoMovieMotionHumanSustainedForceRule } from "./IAutoMovieMotionHumanSustainedForceRule";

/** A tagged force value: constant, or a rule of film time. */
export type IAutoMovieMotionHumanSustainedForceValue =
  | IAutoMovieMotionHumanSustainedForceConstant
  | IAutoMovieMotionHumanSustainedForceRule;

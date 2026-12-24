import type { IAutoMovieMotionHumanSustainedForceConstant } from "./IAutoMovieMotionHumanSustainedForceConstant";
import type { IAutoMovieMotionHumanSustainedForceRule } from "./IAutoMovieMotionHumanSustainedForceRule";

/**
 * A tagged force value: constant, or a rule of film time.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanSustainedForceValue =
  | IAutoMovieMotionHumanSustainedForceConstant
  | IAutoMovieMotionHumanSustainedForceRule;

import type { IAutoMovieMotionHumanResolveExplicitBend } from "./IAutoMovieMotionHumanResolveExplicitBend";
import type { IAutoMovieMotionHumanResolveNamedBend } from "./IAutoMovieMotionHumanResolveNamedBend";

/**
 * A tagged elbow preset: a named arm preset or explicit shares.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanResolveBendPreset =
  | IAutoMovieMotionHumanResolveNamedBend
  | IAutoMovieMotionHumanResolveExplicitBend;

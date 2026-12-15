import type { IAutoMovieMotionHumanResolveExplicitBend } from "./IAutoMovieMotionHumanResolveExplicitBend";
import type { IAutoMovieMotionHumanResolveNamedBend } from "./IAutoMovieMotionHumanResolveNamedBend";

/** A tagged elbow preset: a named arm preset or explicit shares. */
export type IAutoMovieMotionHumanResolveBendPreset =
  | IAutoMovieMotionHumanResolveNamedBend
  | IAutoMovieMotionHumanResolveExplicitBend;

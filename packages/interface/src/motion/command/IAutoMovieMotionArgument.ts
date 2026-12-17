import type { IAutoMovieMotionCutArgument } from "./IAutoMovieMotionCutArgument";
import type { IAutoMovieMotionInputArgument } from "./IAutoMovieMotionInputArgument";
import type { IAutoMovieMotionSlotArgument } from "./IAutoMovieMotionSlotArgument";

/** Bind a named input, projected clock instant or earlier scalar or movement result in the callee. */
export type IAutoMovieMotionArgument =
  | IAutoMovieMotionCutArgument
  | IAutoMovieMotionInputArgument
  | IAutoMovieMotionSlotArgument;

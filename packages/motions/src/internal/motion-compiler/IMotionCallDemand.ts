import type { IAutoMovieMotionArgument } from "@automovie/interface";

/** Arguments read on every path for a direct invocation with or without its result. */
export interface IMotionCallDemand {
  readonly effects: readonly IAutoMovieMotionArgument[];
  readonly output: readonly IAutoMovieMotionArgument[];
}

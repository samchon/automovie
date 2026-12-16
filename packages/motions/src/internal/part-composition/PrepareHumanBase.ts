import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";

/** Bind an existing clock without widening the caller's phase names or aliases. */
export type PrepareHumanBase = <Phase extends string = string, Alias extends string = never>(
  context: IAutoMovieMotionHumanActionContext,
  binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
) => ReturnType<ReturnType<typeof AutoMovieMotionCompiler.human>>;

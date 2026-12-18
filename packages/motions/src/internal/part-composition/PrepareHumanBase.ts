import type { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/**
 * Bind an existing clock and base: the declared composition itself, whose
 * binding names its phases as strings.
 */
export type PrepareHumanBase = ReturnType<
  typeof AutoMovieMotionCompiler.human<string>
>;

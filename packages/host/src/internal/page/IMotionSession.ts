import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerStaging } from "@automovie/interface";

/** The operations of a compiler session that prepare one module. */
export interface IMotionSession {
  readonly replace: AutoMovieCompiler["replace"];
  readonly staging: Pick<IAutoMovieCompilerStaging, "keep">;
}

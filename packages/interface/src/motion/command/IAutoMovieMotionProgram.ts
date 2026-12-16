import type { IAutoMovieMotionDefinition } from "./IAutoMovieMotionDefinition";

/** An ordered forest of reusable motion definitions. */
export interface IAutoMovieMotionProgram {
  /** Each root binds independently in the same environment. */
  readonly roots: readonly IAutoMovieMotionDefinition[];
}

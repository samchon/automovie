import type { IAutoMovieMotionDefinition } from "@automovie/interface";

import type { IMotionBlock } from "./IMotionBlock";

/** Admitted roots and their shared lowered definitions. */
export interface IMotionProgram {
  readonly roots: readonly IAutoMovieMotionDefinition[];
  readonly blocks: ReadonlyMap<IAutoMovieMotionDefinition, IMotionBlock>;
}

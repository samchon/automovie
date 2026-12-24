import type { IAutoMovieConstraintError, IAutoMovieResult } from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/** Read what a rig shows in a pose. */
export interface IAutoMovieCompilerMotionQuery {
  /** Prepare a skeleton and its expression bindings independently of any motion. */
  prepareRig(
    input: IAutoMovieCompilerMotion.IRig,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IRigReader, IAutoMovieConstraintError, null>;
}

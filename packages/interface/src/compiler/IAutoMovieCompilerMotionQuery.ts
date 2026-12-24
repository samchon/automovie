import type { IAutoMovieConstraintError, IAutoMovieResult } from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/** Read what a rig shows in a pose. */
export interface IAutoMovieCompilerMotionQuery {
  /** Prepare the poses of a skeleton independently of any motion. */
  prepareRig(
    input: IAutoMovieCompilerMotion.IRig,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IRigReader, IAutoMovieConstraintError, null>;
}

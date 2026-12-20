import type { IAutoMovieCompilerScope } from "../compiler";
import type { IAutoMovieEnvironment } from "./IAutoMovieEnvironment";

/** E6 immutable rest snapshot. MoveIt PlanningSceneConstPtr shares a checked scene. */
export interface IAutoMovieCompiledEnvironment
  extends IAutoMovieEnvironment, IAutoMovieCompilerScope {
  /** Content identity of the checked layout. Products are requested independently. */
  readonly key: string;

  /** Source revision retained by prepared readers after a refused edit. */
  readonly revision: number;
}

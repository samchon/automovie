import type { IAutoMovieCompilerNode, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieMotionPerformance } from "../motion";

/**
 * One named staging of a performance.
 *
 * The performance owns its physical environment. Film selects an occurrence without changing motion inputs.
 */
export interface IAutoMovieScene extends IAutoMovieCompilerNode {
  readonly type: "scene";
  /** Display label, null for an unnamed scene. */
  readonly name: string | null;
  readonly performance: IAutoMovieCompilerUse<IAutoMovieMotionPerformance>;
}

import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
import type { IAutoMovieMotionPerformance } from "../motion";

/** A scene whose movement is a performance. The performance owns its environment. */
export interface IAutoMovieScenePerformed extends IAutoMovieCompilerNode {
  readonly type: "scene";
  /** Display label, null for an unnamed scene. */
  readonly name: string | null;
  readonly performance: IAutoMovieCompilerUse<IAutoMovieMotionPerformance>;
}

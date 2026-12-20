import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieEnvironmentContent } from "./IAutoMovieEnvironmentContent";
import type { IAutoMovieEnvironmentPlace } from "./IAutoMovieEnvironmentPlace";

/** A content standing in one frame. */
export interface IAutoMovieEnvironmentEntryPlaced extends IAutoMovieCompilerNode {
  readonly type: "place";

  /**
   * What stands here. Entries with equal contents are computed once and placed
   * many times.
   */
  content: IAutoMovieEnvironmentContent;

  /** Where it stands; at the environment's origin when absent. */
  place?: IAutoMovieEnvironmentPlace;
}

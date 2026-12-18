import type { IAutoMovieEnvironmentContent } from "./IAutoMovieEnvironmentContent";
import type { IAutoMovieEnvironmentPlace } from "./IAutoMovieEnvironmentPlace";

/** A content standing in one frame. */
export interface IAutoMovieEnvironmentEntryPlaced {
  /** Id, unique in the environment. It also names the entry's own frame. */
  id: string;

  /**
   * What stands here. Entries with equal contents are computed once and placed
   * many times.
   */
  content: IAutoMovieEnvironmentContent;

  /** Where it stands; at the environment's origin when absent. */
  place?: IAutoMovieEnvironmentPlace;
}

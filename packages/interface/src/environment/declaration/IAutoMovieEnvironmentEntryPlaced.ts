import type {
  IAutoMovieChoiceCondition,
  IAutoMovieCompilerNode,
} from "../../compiler";
import type { IAutoMovieEnvironmentContent } from "./IAutoMovieEnvironmentContent";
import type { IAutoMovieEnvironmentPlace } from "./IAutoMovieEnvironmentPlace";

/** A content standing in one frame. */
export interface IAutoMovieEnvironmentEntryPlaced extends IAutoMovieCompilerNode {
  readonly type: "place";

  /**
   * The options of the environment under which it stands. A list asks for all of them.
   * Absent, it always stands. Entries that never stand together may share an id.
   */
  when?: IAutoMovieChoiceCondition | readonly IAutoMovieChoiceCondition[];

  /**
   * What stands here. Entries with equal contents are computed once and placed
   * many times.
   */
  content: IAutoMovieEnvironmentContent;

  /** Where it stands; at the environment's origin when absent. */
  place?: IAutoMovieEnvironmentPlace;
}

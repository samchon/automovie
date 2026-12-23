import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";

/**
 * Statements that belong together under one id, such as those that one builder
 * returns.
 *
 * Its statements mean what they would mean without it, at the same place in the
 * order. Ids inside it belong to it, so the same builder can be used twice. A
 * reference inside the group finds an id of the group first and then one outside.
 * A reference from outside puts the id of the group and a slash before it, such
 * as `first/end`. An id itself has no slash.
 */
export interface IAutoMovieStagingGroup extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "group";

  /** The statements. */
  readonly statements: readonly IAutoMovieStagingStatement[];
}

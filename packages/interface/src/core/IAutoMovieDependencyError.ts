import type { IAutoMovieConstraintError } from "../errors/IAutoMovieConstraintError";

/** A slot reference or dependency cycle that prevents a complete ordering. */
export interface IAutoMovieDependencyError extends IAutoMovieConstraintError {
  readonly kind: "type";
  readonly severity: "error";

  /** A reference outside the declared slots or a closed dependency path. */
  readonly cause: "reference" | "cycle";

  /**
   * Slot ordinals in the supplied graph.
   *
   * A bad edge gives the owner and missing slot. A bad query gives only the
   * missing slot. For a hole in an array, the path identifies the absent
   * entry and the witness includes only the row owner, if any. A cycle
   * follows prerequisites from consumer to input and repeats its first slot
   * at the end. The finding's path identifies the closing edge.
   */
  readonly witness: readonly number[];
}

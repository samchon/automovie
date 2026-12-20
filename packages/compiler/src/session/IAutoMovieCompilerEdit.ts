import type { IAutoMovieDeclaration } from "@automovie/interface";

/**
 * Apply disjoint changes to one entry atomically.
 *
 * Omitted or empty lists do nothing. Duplicate identities, conflicting
 * edits and missing targets for removal or update refuse the entire batch.
 */
export interface IAutoMovieCompilerEdit {
  /** Append in order. Declared and supplied models share an id space. */
  readonly add?: readonly IAutoMovieDeclaration[];

  /** Existing roots retain their positions. */
  readonly update?: readonly IAutoMovieDeclaration[];
  readonly remove?: readonly Pick<IAutoMovieDeclaration, "type" | "id">[];
}

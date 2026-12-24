import type { IAutoMovieDeclaration } from "@automovie/interface";

/**
 * Apply disjoint changes to one entry together.
 *
 * Omitted or empty lists do nothing. Of several changes to one identity the
 * first counts. A missing target for removal or update is told. The other
 * changes are made all the same.
 */
export interface IAutoMovieCompilerEdit {
  /** Append in order. Declared and supplied models share an id space. */
  readonly add?: readonly IAutoMovieDeclaration[];

  /** Existing roots retain their positions. */
  readonly update?: readonly IAutoMovieDeclaration[];
  readonly remove?: readonly Pick<IAutoMovieDeclaration, "type" | "id">[];
}

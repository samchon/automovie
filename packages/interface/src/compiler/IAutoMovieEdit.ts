import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/**
 * Atomic, disjoint root changes. Duplicate or conflicting identities refuse.
 * Omitted or empty lists do nothing. A missing removal or update refuses.
 */
export interface IAutoMovieEdit {
  /** Append in order. Declared and supplied models share an id space. */
  readonly add?: readonly IAutoMovieDeclaration[];
  /** Existing roots retain their positions. */
  readonly update?: readonly IAutoMovieDeclaration[];
  readonly remove?: readonly Pick<IAutoMovieDeclaration, "type" | "id">[];
}

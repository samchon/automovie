import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";

/** Address of a declaration's owner in a public query. */
export interface IAutoMovieCompilerScope {
  /** Enclosing owner ids, outermost first. Omit for the module root. */
  readonly scope?: readonly IAutoMovieCompilerOwner[];
}

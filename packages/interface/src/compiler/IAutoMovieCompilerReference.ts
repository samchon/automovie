import type { IAutoMovieCompilerNode } from "./IAutoMovieCompilerNode";
import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";

/** A use of a named declaration at the authored reference location. */
export interface IAutoMovieCompilerReference extends IAutoMovieCompilerNode {
  readonly type: "reference";

  /** Explicit owner ids from the root. Omission searches outward from the use. */
  readonly scope?: readonly IAutoMovieCompilerOwner[];
}

import type { IAutoMovieCompilerNode } from "./IAutoMovieCompilerNode";
import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/** A use of a named declaration at the authored reference location. */
export interface IAutoMovieCompilerReference<
  Target extends IAutoMovieDeclaration["type"],
> extends IAutoMovieCompilerNode {
  readonly type: "reference";
  /** Distinguish declarations sharing an id across families, such as `"model"`, `"part-model"` and `"human"`. */
  readonly target: Target;

  /** Explicit owner ids from the root. Omission searches outward from the use. */
  readonly scope?: readonly IAutoMovieCompilerOwner[];
}

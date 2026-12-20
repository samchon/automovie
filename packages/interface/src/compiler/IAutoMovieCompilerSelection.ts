import type { IAutoMovieCompilerScope } from "./IAutoMovieCompilerScope";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/**
 * Select one declaration in the current entry without detaching it from
 * its lexical owners. A pin resolves against its snapshot. An ordinary
 * query resolves again after edits, including references to sibling nodes.
 */
export interface IAutoMovieCompilerSelection<
  Target extends IAutoMovieDeclaration["type"],
> extends IAutoMovieCompilerScope {
  readonly target: Target;
  readonly id: string;
}

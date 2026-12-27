import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IPartGiven } from "./IPartGiven";

/**
 * A tree of part uses in which every size and choice is decided. An occurrence is named by the
 * JSON text of its path, whose first segment is the id of the tree.
 */
export interface IBoundPartTree {
  /** The root. Each use that stands has its numbers in `values` and their units in its draw. */
  readonly root: IAutoMoviePartUse;

  /** The bound use of each keyed copy. */
  readonly copies: ReadonlyMap<string, IAutoMoviePartUse>;

  /** The occurrences of registered models. */
  readonly references: ReadonlyMap<string, IBoundPartTree.IReference>;

  /** What is wrong, at its place below the root. */
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];

  /** What was assumed. */
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}

export namespace IBoundPartTree {
  /** One occurrence of a registered model. */
  export interface IReference {
    /** Place of the reference in the declaration. */
    readonly at: readonly (string | number)[];

    /** What the occurrence gives to the model. Absent, the model stands as it is declared. */
    readonly given?: IPartGiven;
  }
}

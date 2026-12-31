import type { IAutoMovieCompilerRequest } from "@automovie/interface";

import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";

/** The declarations that a computation sees. */
export interface IPlace {
  readonly entry: string;

  /**
   * Names the entry and the kind and id of each inline declaration, outermost
   * first. Their content is no part of it, so a new version of an inline
   * declaration meets the answers of the last one.
   */
  readonly view: string;

  /** The submitted declarations, and the same with the inline ones laid over them. */
  readonly base: IForest;
  readonly forest: IForest;

  /** The inline declarations that lie in the forest, outermost first. */
  readonly chain: readonly IRoot[];

  /** What a computation reaches as the request. */
  readonly owner: IAutoMovieCompilerRequest | undefined;

  /** The same request before any inline bindings, for verification at the entry. */
  readonly entryOwner?: IAutoMovieCompilerRequest | undefined;
}

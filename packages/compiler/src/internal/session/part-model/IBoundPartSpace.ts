import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { IPartOccurrences } from "./IPartOccurrences";

/**
 * A space in whose parts every size and choice is decided. The path of an occurrence starts with
 * the path of its placement or opening, joined by slashes.
 */
export interface IBoundPartSpace extends IPartOccurrences {
  /** The space. Copies of one declared space stay one object. */
  readonly space: IAutoMoviePartSpace;

  /** What is wrong with the uses, at their place in the space. */
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];

  /** What was assumed for them. */
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}

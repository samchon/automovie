import type { IAutoMoviePartUse } from "@automovie/interface";

import type { IBoundPartReference } from "./IBoundPartReference";

/** The occurrences of what was bound, by the paths that the assembler gives them. */
export interface IPartOccurrences {
  /** The occurrence of a registered model, or undefined where none stands. */
  readonly referenceAt: (path: readonly string[]) => IBoundPartReference | undefined;

  /** The bound use of a keyed copy, or undefined where none stands. */
  readonly copyAt: (path: readonly string[]) => IAutoMoviePartUse | undefined;
}

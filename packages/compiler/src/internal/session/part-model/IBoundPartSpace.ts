import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { IPartOccurrences } from "./IPartOccurrences";
import type { IBoundPartTree } from "./IBoundPartTree";

/**
 * A space in whose parts every size and choice is decided. The path of an occurrence starts with
 * the JSON text of the segments of its placement or opening.
 */
export interface IBoundPartSpace extends IPartOccurrences {
  /** The space. Copies of one declared space stay one object. */
  readonly space: IAutoMoviePartSpace;

  /** Whether a placement can require slot checks after the layout is known. */
  readonly mayHaveSlots: boolean;
  /** Binding for the JSON-encoded placement path, including keyed copies. */
  readonly useAt: (key: string) =>
    { readonly root: string; readonly tree: IBoundPartTree; readonly keyed: boolean } | undefined;

  /**
   * Effective positive uniform scale factor (`!== 1`) for a placed occurrence, keyed copy,
   * or opening path, preserved even when `bindPartTree` strips `scale` onto `referenceAt.given.scale` (#8814).
   */
  readonly scaleAt: (path: readonly string[]) => number | undefined;

  /** What is wrong with the uses, at their place in the space. */
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];

  /** What was assumed for them. */
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}

import type { IAutoMovieComposition } from "./IAutoMovieComposition";

/** Parts starting together. */
export interface IAutoMovieCompositionParallel {
  /** Discriminator. */
  type: "parallel";

  /**
   * Children in declaration order with a common start. Duration is their
   * latest end; an empty group has zero duration.
   */
  parts: readonly IAutoMovieComposition[];
}

import type { IAutoMovieComposition } from "./IAutoMovieComposition";

/** Parts one after another. */
export interface IAutoMovieCompositionSequence {
  /** Discriminator. */
  type: "sequence";

  /**
   * Children in declaration order; each starts at the previous child's end.
   * An empty sequence has zero duration at its inherited start.
   */
  parts: readonly IAutoMovieComposition[];
}

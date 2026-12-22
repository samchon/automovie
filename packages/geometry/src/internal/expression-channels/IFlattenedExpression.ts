import type { AutoMovieFacialControlChannel } from "@automovie/interface";

/** An expression recipe as one weight per channel it names. */
export interface IFlattenedExpression {
  /** The weights in `[0, 1]`. A channel the recipe names and silences stays at 0. */
  readonly weights: ReadonlyMap<AutoMovieFacialControlChannel, number>;

  /**
   * The names of the recipes that reach themselves, from the first back to
   * itself, or null for a recipe that ends. A cycle has no weights.
   */
  readonly cycle: readonly string[] | null;
}

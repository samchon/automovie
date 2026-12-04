import type { AutoMovieArchetypeSiegeEngine } from "../../../weapons/AutoMovieArchetypeSiegeEngine";

/**
 * A siege engine's dimensions.
 */
export type Drawn = Readonly<
  Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
>;

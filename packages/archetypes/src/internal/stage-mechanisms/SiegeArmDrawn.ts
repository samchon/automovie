import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";

/**
 * A siege engine's dimensions.
 */
export type SiegeArmDrawn = Readonly<
  Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
>;

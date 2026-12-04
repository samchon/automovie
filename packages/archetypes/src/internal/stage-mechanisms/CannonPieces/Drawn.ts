import type { AutoMovieArchetypeCannon } from "../../../weapons/AutoMovieArchetypeCannon";

/**
 * A cannon's drawn and read dimensions.
 */
export type Drawn = Readonly<
  Partial<Record<AutoMovieArchetypeCannon.Dimension, number>>
>;

import type { AutoMovieArchetypeLongGun } from "../../../weapons/AutoMovieArchetypeLongGun";

/**
 * A long gun's drawn and read dimensions.
 */
export type Drawn = Readonly<
  Partial<Record<AutoMovieArchetypeLongGun.Dimension, number>>
>;

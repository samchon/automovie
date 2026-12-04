import type { AutoMovieArchetypeHandgun } from "../../../weapons/AutoMovieArchetypeHandgun";

/**
 * A handgun's drawn and read dimensions.
 */
export type Drawn = Readonly<
  Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>
>;

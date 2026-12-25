import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";

/**
 * What a polo mallet measures where its author says nothing: a level head, and
 * the cord of the wrist sling, estimated, metres.
 */
export const POLO_MALLET_REFERENCE = {
  slingDiameter: 0.008,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypePoloMallet.Dimension, number>>
>;

import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";

/**
 * What a lariat measures where its author says nothing, metres, all estimates:
 * how far the coil hangs past the swinging hand, and the length of rope each
 * hand takes.
 */
export const LARIAT_REFERENCE = {
  slack: 0.3,
  holdLength: 0.1,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeLariat.Dimension, number>>
>;

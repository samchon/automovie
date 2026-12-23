import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

/** The binding of a bound edge where its author says nothing, metres; authored. */
export const SHIELD_BINDING = {
  binding: 0.004,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeShield.Dimension, number>>
>;

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";

/** How long the hand's place on a lance is where its author says nothing; authored. */
export const POLEARM_GRIP = {
  gripLength: 0.12,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypePolearm.Dimension, number>>
>;

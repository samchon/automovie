import type { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";

/** An authored layout; no specimen was measured, and every value is a choice that its author may replace. */
export const MYRIAPOD_REFERENCE: Readonly<
  Record<AutoMovieArchetypeMyriapod.Dimension, number>
> = {
  length: 0.18,
  mass: 0.02,
};

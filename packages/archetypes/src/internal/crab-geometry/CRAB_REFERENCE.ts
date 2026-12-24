import type { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";

/** An authored layout; no specimen was measured, and every value is a choice that its author may replace. */
export const CRAB_REFERENCE: Readonly<
  Record<AutoMovieArchetypeCrab.Dimension, number>
> = {
  width: 0.15,
  mass: 0.35,
};

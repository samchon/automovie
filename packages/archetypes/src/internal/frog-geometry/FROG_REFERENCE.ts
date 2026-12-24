import type { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";

/** An authored layout; no specimen was measured, and every value is a choice that its author may replace. */
export const FROG_REFERENCE: Readonly<
  Record<AutoMovieArchetypeFrog.Dimension, number>
> = {
  length: 0.09,
  mass: 0.06,
};

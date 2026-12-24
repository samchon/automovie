import type { AutoMovieArchetypeNematode } from "../../models/animals/wildlife/AutoMovieArchetypeNematode";

/** An authored layout; no specimen was measured. */
export const NEMATODE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeNematode.Dimension, number>
> = {
  length: 0.25,
  diameter: 0.005,
  mass: 0.004,
};

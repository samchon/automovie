import type { AutoMovieArchetypeNematode } from "../../models/animals/wildlife/AutoMovieArchetypeNematode";

/** The sizes are estimates that an author can state over. */
export const NEMATODE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeNematode.Dimension, number>
> = {
  length: 0.25,
  diameter: 0.005,
  mass: 0.004,
};

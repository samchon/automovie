import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";

/** The build of a pram. The sizes are estimates that an author can state over. */
export const PRAM_BUILD: Readonly<AutoMovieArchetypePram.IBuild> = {
  hold: 0.5,
  pedal: 0.012,
  beside: 0.005,
  hub: 0.008,
  head: 3,
};

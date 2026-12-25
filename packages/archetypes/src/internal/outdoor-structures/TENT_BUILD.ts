import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";

/** The build of a tent. The sizes are estimates that an author can state over. */
export const TENT_BUILD: Readonly<AutoMovieArchetypeTent.IBuild> = {
  pole: 0.0125,
  line: 0.003,
  reach: 1,
  peg: { radius: 0.005, stands: 0.04 },
};

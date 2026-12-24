import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";

/** The build of a tent. All of it is authored: none was measured. */
export const TENT_BUILD: Readonly<AutoMovieArchetypeTent.IBuild> = {
  pole: 0.0125,
  line: 0.003,
  reach: 1,
  peg: { radius: 0.005, stands: 0.04 },
};

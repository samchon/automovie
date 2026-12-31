import type { AutoMovieArchetypeHat } from "../../../../../templates/props/AutoMovieArchetypeHat";

/** How each hat is cut. The sizes are estimates that an author can state over. */
export const HAT_BUILD: AutoMovieArchetypeHat.IBuild = {
  brimHat: { taper: 1, pinch: 0.02 },
  baseballCap: {
    side: 0.3,
    arch: 0.2,
    outline: [
      { turn: 15, reach: 0.97, rise: 0.93 },
      { turn: 30, reach: 0.86, rise: 0.73 },
      { turn: 45, reach: 0.6, rise: 0.41 },
      { turn: 60, reach: 0.12, rise: 0 },
    ],
    pinch: 2,
    palm: 0.4,
  },
  beanie: { lip: 0.25, palm: 0.4 },
};

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";

/** How each hat is cut. All of it is authored: none was measured. */
export const HAT_BUILD: AutoMovieArchetypeHat.IBuild = {
  brimHat: { taper: 1, pinch: 0.02, color: "#3a3d42" },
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
    color: "#27496d",
  },
  beanie: { lip: 0.25, palm: 0.4, color: "#7a3b3b" },
};

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";

/** The builds of a bud and its case. The sizes are estimates that an author can state over. */
export const EARBUDS_BUILDS: AutoMovieArchetypeEarbuds.IBuilds = {
  earbud: {
    neck: 0.2,
    tip: { depth: 0.6, seat: 0.4, density: 0.5 },
  },
  chargingCase: {
    wall: 0.125,
    pocket: 0.8,
    corner: 0.25,
    innerCorner: 0.5,
  },
};

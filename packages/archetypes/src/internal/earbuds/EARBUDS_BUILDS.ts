import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";

/** The builds of a bud and its case. All of it is authored: none was measured. */
export const EARBUDS_BUILDS: AutoMovieArchetypeEarbuds.IBuilds = {
  earbud: {
    neck: 0.2,
    tip: { depth: 0.6, seat: 0.4, density: 0.5 },
    shellColor: "#f2f2f0",
    tipColor: "#c9cbce",
  },
  chargingCase: {
    wall: 0.125,
    pocket: 0.8,
    corner: 0.25,
    shellColor: "#eceeee",
    deckColor: "#d9dbdc",
  },
};

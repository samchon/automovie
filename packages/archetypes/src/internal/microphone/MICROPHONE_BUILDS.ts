import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/** The builds of a lavalier and a desk stand. All of it is authored: none was measured. */
export const MICROPHONE_BUILDS: AutoMovieArchetypeMicrophone.IBuilds = {
  lavalier: { foam: 0.8, bend: 0.25, lever: 0.25 },
  deskStand: {
    grille: [
      { at: 0.25, radius: 1 },
      { at: 0.75, radius: 1 },
      { at: 1, radius: 0.8 },
    ],
    band: 0.12,
    button: [
      { at: 0, radius: 1 },
      { at: 0.75, radius: 1 },
      { at: 1, radius: 0.8 },
    ],
  },
};

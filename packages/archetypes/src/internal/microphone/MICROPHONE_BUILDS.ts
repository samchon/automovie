import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/**
 * The builds of a lavalier, a desk stand and the stands that hold a microphone.
 * The sizes are estimates that an author can state over.
 */
export const MICROPHONE_BUILDS: AutoMovieArchetypeMicrophone.IBuilds = {
  lavalier: { foam: 0.8, bend: 0.25, lever: 0.25, mount: 2 },
  stand: {
    clutch: { thick: 1.4, long: 1.2, turn: 90 },
    knob: { thick: 1.2, reach: 1.5, turn: 180 },
    boom: 1,
    clip: 1,
  },
  deskStand: {
    grille: [
      { at: 0.25, radius: 1 },
      { at: 0.75, radius: 1 },
      { at: 1, radius: 0.8 },
    ],
    band: 0.12,
    bandPlace: 0.5,
    button: [
      { at: 0, radius: 1 },
      { at: 0.75, radius: 1 },
      { at: 1, radius: 0.8 },
    ],
  },
};

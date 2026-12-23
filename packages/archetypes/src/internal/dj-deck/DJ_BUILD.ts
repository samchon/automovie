import type { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";

/** The build of a console. All of it is authored: none was measured. */
export const DJ_BUILD: AutoMovieArchetypeDjDeck.IBuild = {
  layout: {
    platter: { x: 0.32, z: -0.1 },
    mixer: 0.06,
    knobs: [-0.36, -0.24, -0.12],
    channel: 0.15,
    crossfader: 0.38,
  },
  deck: 0.1,
  rim: 1.06,
  fingers: 0.7,
  cap: { length: 0.6, height: 0.5 },
};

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
  footColor: "#0f0f11",
  consoleColor: "#1c1d21",
  deckColor: "#26282d",
  spindleColor: "#55595f",
  platterColor: "#2e3036",
  rimColor: "#8a8f96",
  markColor: "#f4f4f2",
  knobColor: "#3a3d44",
  stemColor: "#8a8f96",
  faderColor: "#c9ccd0",
  faderMarkColor: "#111114",
  cueColor: "#e27a2c",
};

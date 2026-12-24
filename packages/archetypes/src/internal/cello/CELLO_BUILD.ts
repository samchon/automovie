import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { BOWED_FORM } from "../stringed-instruments/BOWED_FORM";

/** The build of a cello. All of it is authored: none was measured. */
export const CELLO_BUILD: AutoMovieArchetypeCello.IBuild = {
  ...BOWED_FORM,
  outline: {
    lower: 0.24,
    upper: 0.21,
    waist: [
      { wide: 0.55, up: 0.46 },
      { wide: 0.5, up: 0.53 },
      { wide: 0.54, up: 0.61 },
    ],
  },
  plate: 0.05,
  soundHole: { across: 0.32, width: 0.04, length: 0.17 },
  neck: { depth: 0.6, board: 0.2, flare: 1.36 },
  bridge: [
    { up: 0, wide: 7.5, thick: 0.14 },
    { up: 0.35, wide: 5.2, thick: 0.12 },
    { up: 1, wide: 4, thick: 0.06 },
  ],
  tailpiece: {
    lower: { up: 0.05, wide: 2.2, off: 0.15 },
    upper: { up: 0.3, wide: 4.4, off: 0.42 },
  },
  strings: { thick: 0.16, nut: 0.65 },
  pegs: { along: [0.32, 0.16, 0.08, 0.24], turn: 360 },
  endpin: { thick: 0.4, draw: 0.9, screw: { thick: 0.35, reach: 1, wing: 1, turn: 180 } },
  pegbox: 0.4,
  pegboxLean: 0.25,
  endpinColor: "#b9bcc2",
  endpinTuck: 0.03,
  endButton: [0.03, 1],
  endButtonBore: 1.05,
  kneeContact: 0.15,
  chestContact: [0.8, 0.9],
  neckContact: [0.8, 0.7],
};

import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { BOWED_FORM } from "./BOWED_FORM";

/**
 * The build of a violin whose author states none. Shares taken from the 4/4
 * column of Hans Johannsson's table are marked; the rest is estimated.
 *
 * @reference [Hans Johannsson, Violin Measurements](http://www.hansjohannsson.com/page25/rapidweaver%20export/mesv.html):
 *   4/4 violin body, neck, bridge and pegbox shares.
 */
export const VIOLIN_BUILD: AutoMovieArchetypeViolin.IBuild = {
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
  // A 4 mm edge beside ribs of 30 mm.
  plate: 0.105,
  // Holes 75 mm long.
  soundHole: { across: 0.32, width: 0.04, length: 0.21 },
  // A board 270 mm long, 43 mm wide at its end and 27 mm over the belly at the bridge.
  neck: { board: 0.29, flare: 1.755, length: 0.826, projection: 0.818 },
  // Feet 41 mm wide and 4.5 mm thick.
  bridge: [
    { up: 0, wide: 3.62, thick: 0.136 },
    { up: 0.35, wide: 2.6, thick: 0.11 },
    { up: 1, wide: 3.6, thick: 0.045 },
  ],
  tailpiece: {
    lower: { up: 0.05, wide: 1.8, off: 0.2 },
    upper: { up: 0.32, wide: 3.7, off: 0.42 },
  },
  string: 0.07,
  // The outer pegs stand 55 mm apart and the next two 16 mm in a pegbox of 75 mm.
  pegs: { along: [0.27, 0.8, 0.48, 0.07] },
  pegboxLean: 0.2,
  endButton: [0.2, 0.03, 0.02],
};

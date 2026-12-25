import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";

/** The build of a harp whose author states none; all of it is an estimate. */
export const HARP_BUILD: AutoMovieArchetypeHarp.IBuild = {
  // The white keys from C3 to C6.
  pitches: [
    48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79,
    81, 83, 84,
  ],
  row: { from: 0.1, to: 0.9 },
  // Down behind the pillar's top and up again to the sound box.
  neck: [
    { at: 0.15, rise: -0.022 },
    { at: 0.3, rise: -0.043 },
    { at: 0.45, rise: -0.055 },
    { at: 0.6, rise: -0.053 },
    { at: 0.75, rise: -0.038 },
    { at: 0.9, rise: -0.016 },
  ],
  neckHeight: 1,
  // Boards 6 mm thick round a box of 100 mm.
  board: 0.06,
  highest: 0.5,
  // Strings 4 mm beside a neck 50 mm wide, on pins 5 mm thick.
  pins: { aside: 0.08, past: 0.08, thick: 0.1, out: 0.4 },
};

import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";

/** The build of a harp whose author states none; all of it is authored. */
export const HARP_BUILD: AutoMovieArchetypeHarp.IBuild = {
  // The white keys from C3 to C6.
  pitches: [
    48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79,
    81, 83, 84,
  ],
  row: { from: 0.1, to: 0.9 },
  // Boards 6 mm thick round a box of 100 mm.
  board: 0.06,
  highest: 0.5,
  // Strings 4 mm beside a neck 50 mm wide, on pins 5 mm thick.
  pins: { aside: 0.08, thick: 0.1, out: 0.4 },
};

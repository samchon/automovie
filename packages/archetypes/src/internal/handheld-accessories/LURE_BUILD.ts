import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";

/** The build of a small diving plug with two treble hooks. The sizes are estimates that an author can state over. */
export const LURE_BUILD: Readonly<AutoMovieArchetypeLure.IBuild> = {
  section: [
    [0, 0.25],
    [0.15, 0.8],
    [0.45, 1],
    [0.8, 0.75],
    [1, 0.3],
  ],
  lipWidth: 0.8,
  hangs: {
    frontHook: { down: 0.45, ahead: 0.1 },
    rearHook: { down: 0.35, ahead: -0.36 },
  },
  points: 3,
  point: { out: 0.3, up: 0.35 },
  swing: 80,
};

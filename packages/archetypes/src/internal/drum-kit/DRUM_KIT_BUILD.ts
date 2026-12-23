import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";

/** The build of a kit. All of it is authored: none was measured. */
export const DRUM_KIT_BUILD: AutoMovieArchetypeDrumKit.IBuild = {
  beater: { axle: 0.175, rod: 0.345, head: 0.18, gearing: 3.5 },
  cymbal: {
    bow: 0.01,
    bell: [
      { up: 0, wide: 0.24 },
      { up: 0.025, wide: 0.18 },
      { up: 0.04, wide: 0.1 },
    ],
    tilt: 5,
  },
  drum: { shell: 0.02, hoop: { wide: 1.04, height: 0.08, proud: 0.02 } },
  pedal: { plate: 0.4, thickness: 0.05, frame: 0.48, rail: 0.04, heel: 0.12 },
  legs: { throne: 0.5, snare: 0.45, floorTom: 0.52 },
  spurs: { along: 0.8, out: 0.55 },
};

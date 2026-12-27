import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";

/** The build of a kit. The sizes are estimates that an author can state over. */
export const DRUM_KIT_BUILD: AutoMovieArchetypeDrumKit.IBuild = {
  beater: {
    axle: 0.175,
    rod: 0.345,
    head: 0.18,
    gearing: 3.5,
    bar: 0.6,
    wire: 0.5,
  },
  cymbal: {
    bow: 0.01,
    bell: [
      { up: 0, wide: 0.24 },
      { up: 0.025, wide: 0.18 },
      { up: 0.04, wide: 0.1 },
    ],
    tilt: 5,
    felt: { stiffness: 0.5, damping: 0.01, friction: 0.002 },
    struck: 0.36,
  },
  drum: {
    shell: 0.02,
    skin: 0.03,
    hoop: { wide: 1.04, height: 0.08, proud: 0.02 },
  },
  pedal: {
    plate: 0.4,
    thickness: 0.05,
    bevel: 0.01,
    frame: 0.48,
    rail: 0.04,
    heel: 0.12,
    behind: 0.02,
    toe: 1.05,
    under: 0.9,
  },
  stand: {
    leg: 0.7,
    bore: 0.6,
    spike: 0.4,
    felt: 0.25,
    feltWide: 2,
    nut: { width: 1, height: 0.5 },
    overHung: 2.5,
    overHiHat: 3,
    overPedal: 0.15,
  },
  feet: { throne: 0.2, snare: 0.2, cymbal: 0.6 },
  headings: {
    throne: [60, 180, 300],
    snare: [0, 120, 240],
    floorTom: [60, 180, 300],
    hiHat: [0, 90, 270],
    rideCymbal: [0, 120, 240],
    crashCymbal: [60, 180, 300],
  },
  seat: { height: 0.2, edge: 0.92, bevel: 0.03 },
  legs: { throne: 0.5, snare: 0.45, floorTom: 0.52 },
  spurs: { along: 0.8, out: 0.55 },
};

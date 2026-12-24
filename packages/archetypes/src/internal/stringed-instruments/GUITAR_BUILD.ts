import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { STRINGED_CONSTRUCTION_FRETS } from "./STRINGED_CONSTRUCTION_FRETS";
import { STRINGED_CONSTRUCTION_JOINT } from "./STRINGED_CONSTRUCTION_JOINT";

/**
 * The build of a guitar whose author states none: a dreadnought. The frets and
 * their joint are the Martin D-28's; every share is authored.
 */
export const GUITAR_BUILD: AutoMovieArchetypeGuitar.IBuild = {
  joint: STRINGED_CONSTRUCTION_JOINT,
  frets: STRINGED_CONSTRUCTION_FRETS,
  outline: {
    lower: 0.3,
    upper: 0.215,
    lowerEnd: 42,
    upperEnd: 15,
    waist: [
      { wide: 0.508, up: 0.56 },
      { wide: 0.5, up: 0.615 },
      { wide: 0.504, up: 0.67 },
    ],
  },
  // An upper bout of 11 1/2 in and a waist of 11 in on a body 15 5/8 in wide.
  upperBout: 0.736,
  waist: 0.7,
  // Plates 3 mm thick on a body of 124 mm.
  plate: 0.024,
  side: 0.015,
  heel: 0.8,
  // A hole 4 in across.
  soundHole: { wide: 0.256, up: 0.7 },
  board: 0.29,
  fret: 0.024,
  // Outer strings 1 1/2 in apart on a nut of 1 3/4 in, gauges from 0.012 to 0.053 in.
  strings: {
    span: 0.857,
    gauges: [0.0069, 0.0091, 0.0137, 0.0183, 0.024, 0.0303],
    nut: 0.036,
    saddle: 0.125,
  },
  // A plate 6 in long and 1 3/8 in broad.
  bridge: { long: 0.384, broad: 0.069, high: 0.07 },
  headstock: { thick: 0.65, lean: 0.25 },
  pegs: { along: [0.2, 0.5, 0.8], across: 0.3, turn: 360 },
  sideColor: "#4b2617",
  topColor: "#d9a860",
  neckColor: "#8a5a2b",
  boardColor: "#1f1a17",
  boneColor: "#eee6d2",
  metalColor: "#c8c9cc",
  sectionChamfer: 0.4,
  heelFoot: 0.01,
  heelMiddle: [0.06, 0.6],
  heelTop: 0.2,
  nutLength: 0.12,
  headTaper: 0.15,
  bridgeBevel: 0.2,
  bridgeAhead: 0.15,
  saddleSize: [0.07, 1.3],
  strapButton: [0.15, 0.22],
  heelButtonUp: 0.04,
  stringTail: [0.3, 0.95],
  postRadius: 0.07,
  postRise: [0.08, 0.2],
  gear: [0.35, 0.14, 0.3],
  pegRadius: 0.05,
  pegReach: [0.3, 0.36],
  pegHead: [0.42, 0.15, 0.32],
  pegHeadBevel: 0.03,
  lapContact: 0.2,
};

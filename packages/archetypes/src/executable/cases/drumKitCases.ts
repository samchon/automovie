import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeDrumKit } from "../../templates/music/AutoMovieArchetypeDrumKit";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const { BUILD, REFERENCE: K } = AutoMovieArchetypeDrumKit;

type Changes = Partial<Record<AutoMovieArchetypeDrumKit.Dimension, number>>;

const kit = (changes: Changes = {}) =>
  AutoMovieArchetypeDrumKit.part({
    ...K,
    ...changes,
    kg: changes.mass ?? K.mass,
  });

const fault = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => kit(changes),
  faults: reason,
});

const PRESSED = (K.pedalTravel * Math.PI) / 180;

/** Lowest point of a pressed pedal: the bevelled edge under its toe. */
const TOE_HEIGHT =
  K.pedalHeight -
  K.pedalLength *
    ((1 - BUILD.pedal.bevel) * AutoMovieGeometryMath.sin(PRESSED) +
      (BUILD.pedal.thickness / 2) * AutoMovieGeometryMath.cos(PRESSED));

/** Pieces placed into one another. */
const meeting = (changes: Changes): IArchetypeCase => ({
  create: () => kit(changes),
  faults: true,
});

/** The beater's rod turns back at rest by the pedal's travel times its gearing. */
const BEATER_BACK =
  BUILD.beater.rod * K.bassDiameter * AutoMovieGeometryMath.sin(BUILD.beater.gearing * PRESSED);

const legs = (stand: string): readonly string[] =>
  [0, 1, 2].map((leg) => `${stand}Leg${leg}`);

const drum = (id: string): readonly string[] => [id, `${id}Hoop`, `${id}ResonantHoop`];

const pedal = (id: string): readonly string[] =>
  ["Plate", "Heel", "RailLeft", "RailRight", "ToeBar"].map((part) => `${id}${part}`);

/** What stands on the floor as one piece. */
const PIECES: Readonly<Record<string, readonly string[]>> = {
  throne: ["throneSeat", "throneStand", ...legs("throneStand")],
  snare: [...drum("snare"), "snareStand", ...legs("snareStand")],
  "floor tom": [...drum("tomFloor"), ...legs("tomFloor")],
  "bass drum": [...drum("bassDrum"), "spurLeft", "spurRight"],
  "high tom": drum("tomHigh"),
  "kick pedal": pedal("kickPedal"),
  "hi-hat": ["hiHat", "hiHatLower", "hiHatStand", ...legs("hiHatStand"), ...pedal("hiHatPedal")],
  ride: ["rideCymbal", "rideCymbalStand", ...legs("rideCymbalStand")],
  crash: ["crashCymbal", "crashCymbalStand", ...legs("crashCymbalStand")],
};

/** The reference kit's pieces, each pair of them. */
const PIECES_APART: readonly IArchetypePromise[] = Object.keys(PIECES).flatMap(
  (one, index, names) =>
    names.slice(index + 1).map(
      (other): IArchetypePromise => ({
        name: `the ${one} and the ${other} stand clear of one another`,
        read: { type: "gap", from: PIECES[one]!, to: PIECES[other]! },
        least: 0.005,
      }),
    ),
);

/** What a drummer needs of the kit. */
export const drumKitCases: Readonly<Record<string, IArchetypeCase>> = {
  "drumKit-rest": {
    create: () => kit(),
    promises: [
      RESTING_PROMISE,
      facingPromise("snare", "y", 0),
      facingPromise("hiHat", "y", 0),
      facingPromise("bassDrum", "z", 180),
      partReaches("throneSeat", "y", "max", K.throneHeight),
      partReaches("snareHead", "y", "max", K.snareHeight),
      partReaches("tomHighHead", "y", "max", K.tomHeight),
      partReaches("bassDrumHead", "z", "min", 0),
      partReaches("beaterHead", "z", "max", -BEATER_BACK, 5e-4),
      {
        name: "the open hi-hats stand one gap apart",
        read: { type: "gap", from: ["hiHat"], to: ["hiHatLower"] },
        equals: K.hiHatGap,
        within: 1e-6,
      },
      liesOn("hiHatRod", "hiHatPedalPlate"),
      ...PIECES_APART,
    ],
  },
  "drumKit-kick": {
    create: () => kit(),
    state: travelEndState("kickPedal"),
    promises: [
      partReaches("beaterHead", "z", "max", 0, 5e-4),
      partReaches("kickPedalPlate", "y", "min", TOE_HEIGHT, 1e-6),
    ],
  },
  "drumKit-hi-hat-closed": {
    create: () => kit(),
    state: travelEndState("hiHatPedal"),
    promises: [
      liesOn("hiHat", "hiHatLower"),
      partReaches("hiHatPedalPlate", "y", "min", TOE_HEIGHT, 1e-6),
      {
        name: "the hi-hat's rod goes down with the pedal that pulls it",
        read: { type: "gap", from: ["hiHatRod"], to: ["hiHatPedalPlate"] },
        most: 0.005,
      },
    ],
  },
  "drumKit-ride-tipped": {
    create: () => kit(),
    state: travelEndState("rideTilt"),
    promises: [
      travelPromise("rideTilt"),
      facingPromise("rideCymbal", "y", 5),
      facingPromise("crashCymbal", "y", 0),
    ],
  },
  "drumKit-crash-tipped-back": {
    create: () => kit(),
    state: travelEndState("crashTilt", "reverse"),
    promises: [facingPromise("crashCymbal", "y", 5)],
  },
  "drumKit-small-kick": {
    create: () =>
      AutoMovieArchetypeDrumKit.part({
        ...K,
        bassDiameter: 0.46,
        bassDepth: 0.36,
        tomHeight: 0.75,
        floorTomDiameter: 0.36,
        floorTomDepth: 0.36,
        cymbalDiameter: 0.45,
        pedalLength: 0.26,
        pedalHeight: 0.065,
        pedalTravel: 10,
        kg: 22,
        build: {
          beater: { axle: 0.175, rod: 0.34, head: 0.2, gearing: 4, bar: 0.6, wire: 0.5 },
        },
      }),
    state: travelEndState("kickPedal"),
    promises: [
      RESTING_PROMISE,
      partReaches("beaterHead", "z", "max", 0, 5e-4),
      partReaches("tomHighHead", "y", "max", 0.75),
      partReaches("bassDrumHoop", "x", "max", 0.2392, 1e-3),
    ],
  },
  "drumKit-low-throne": fault(
    { throneHeight: 0.2 },
    "The throne's legs leave its column below the seat.",
  ),
  "drumKit-snare-below-floor": fault(
    { snareHeight: 0.1 },
    "The snare drum stands above its legs.",
  ),
  "drumKit-deep-floor-tom": fault(
    { floorTomDepth: 0.65 },
    "The floor tom stands above the floor.",
  ),
  "drumKit-snare-in-bass-drum": meeting({ snareBack: 0.05 }),
  "drumKit-floor-tom-in-bass-drum": meeting({
    floorTomSide: 0.3,
    floorTomBack: 0.1,
  }),
  "drumKit-floor-tom-on-pedal": meeting({ floorTomSide: 0.26 }),
  "drumKit-low-hi-hat": meeting({ hiHatHeight: 0.7 }),
  "drumKit-low-crash": meeting({ crashHeight: 0.8 }),
  "drumKit-throne-on-pedal": meeting({ throneBack: 0.34, throneDiameter: 0.2 }),
  "drumKit-snare-in-throne": meeting({ snareSide: 0.1, snareBack: 0.55 }),
  "drumKit-pedal-in-axle": fault(
    { pedalHeight: 0.09 },
    "The beater's axle stands above the pedal.",
  ),
  "drumKit-low-pedal": fault(
    { pedalHeight: 0.06 },
    "kickPedalPlate",
  ),
  "drumKit-steep-pedal": fault(
    { pedalTravel: 15 },
    "kickPedalPlate",
  ),
};

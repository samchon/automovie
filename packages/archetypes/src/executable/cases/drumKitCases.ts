import { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { travelEndState } from "./internal/travelEndState";

const K = AutoMovieArchetypeDrumKit.REFERENCE;

type Changes = Partial<Record<AutoMovieArchetypeDrumKit.Dimension, number>>;

const kit = (changes: Changes = {}) =>
  AutoMovieArchetypeDrumKit.create({
    location: { file: "src/executable/cases/drumKitCases.ts", line: 14, column: 3 },
    ...K,
    ...changes,
  });

const refusal = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => kit(changes),
  refused: reason,
});

const PRESSED = (K.pedalTravel * Math.PI) / 180;

/** Lowest point of a pressed pedal: the bevelled edge under its toe. */
const TOE_HEIGHT =
  K.pedalHeight -
  K.pedalLength * (0.99 * Math.sin(PRESSED) + 0.025 * Math.cos(PRESSED));

/** The beater's rod turns back by three and a half pedal travels at rest. */
const BEATER_BACK = 0.345 * K.bassDiameter * Math.sin(3.5 * PRESSED);

const legs = (stand: string): readonly string[] =>
  [0, 1, 2].map((leg) => `${stand}Leg${leg}`);

const drum = (id: string): readonly string[] => [id, `${id}Hoop`, `${id}ResonantHoop`];

const pedal = (id: string): readonly string[] =>
  ["Plate", "Heel", "RailLeft", "RailRight", "ToeBar"].map((part) => `${id}${part}`);

/** What stands on the floor as one piece. */
const PIECES: Readonly<Record<string, readonly string[]>> = {
  throne: ["throneSeat", ...legs("throneStand")],
  snare: [...drum("snare"), ...legs("snareStand")],
  "floor tom": [...drum("tomFloor"), ...legs("tomFloor")],
  "bass drum": [...drum("bassDrum"), "spurLeft", "spurRight"],
  "high tom": drum("tomHigh"),
  "kick pedal": pedal("kickPedal"),
  "hi-hat": ["hiHat", "hiHatLower", ...legs("hiHatStand"), ...pedal("hiHatPedal")],
  ride: ["rideCymbal", ...legs("rideCymbalStand")],
  crash: ["crashCymbal", ...legs("crashCymbalStand")],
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
  "drumKit-low-throne": refusal(
    { throneHeight: 0.2 },
    "The throne's legs leave its column below the seat.",
  ),
  "drumKit-snare-below-floor": refusal(
    { snareHeight: 0.1 },
    "The snare drum stands above its legs.",
  ),
  "drumKit-deep-floor-tom": refusal(
    { floorTomDepth: 0.65 },
    "The floor tom stands above the floor.",
  ),
  "drumKit-wide-snare": refusal(
    { snareDiameter: 0.52 },
    "The snare drum stands clear of the bass drum.",
  ),
  "drumKit-wide-floor-tom": refusal(
    { floorTomDiameter: 0.52 },
    "The floor tom stands clear of the bass drum.",
  ),
  "drumKit-floor-tom-on-pedal": refusal(
    { floorTomSide: 0.28 },
    "The floor tom stands clear of the kick pedal.",
  ),
  "drumKit-low-hi-hat": refusal(
    { hiHatHeight: 0.7 },
    "The hi-hat hangs above the snare drum.",
  ),
  "drumKit-low-crash": refusal(
    { crashHeight: 0.8 },
    "The crash cymbal hangs above the high tom.",
  ),
  "drumKit-throne-on-pedal": refusal(
    { throneDiameter: 0.5 },
    "The throne stands behind the kick pedal.",
  ),
  "drumKit-pedal-in-axle": refusal(
    { pedalHeight: 0.09 },
    "The beater's axle stands above the pedal.",
  ),
  "drumKit-low-pedal": refusal(
    { pedalHeight: 0.06 },
    "A pressed pedal's toe stays above the floor.",
  ),
  "drumKit-steep-pedal": refusal(
    { pedalTravel: 15 },
    "A pedal goes down at most 12 degrees.",
  ),
};

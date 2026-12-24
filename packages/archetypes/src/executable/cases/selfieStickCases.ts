import { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { facingPromise } from "./internal/facingPromise";
import { padPromises } from "./internal/padPromises";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";

const R = AutoMovieArchetypeSelfieStick.REFERENCE;

type Changes = Partial<Omit<AutoMovieArchetypeSelfieStick.IParams, "location" | "id">>;

const stick = (changes: Changes = {}) =>
  AutoMovieArchetypeSelfieStick.create({
    location: { file: "src/executable/cases/selfieStickCases.ts", line: 16, column: 3 },
    ...R,
    ...changes,
  });

/** Height of the phone's seat on the closed stick. */
const SEAT =
  0.05 * R.gripLength +
  R.sectionLength +
  R.neckLength +
  0.81 * R.shaftDiameter +
  R.jawThickness;

/** An author's stick of three stout tubes for a heavier camera; not measured. */
const OWN = {
  tubes: 3,
  gripLength: 0.13,
  gripDiameter: 0.038,
  shaftDiameter: 0.026,
  sectionLength: 0.3,
  neckLength: 0.02,
  overlap: 0.05,
  extension: 0.45,
  clampWidth: 0.05,
  clampDepth: 0.02,
  tubeWall: 0.0015,
  tubePlay: 0.0005,
  gripFloor: 0.01,
  headDiameter: 0.03,
  headSeat: 0.002,
  backWidth: 0.02,
  bevel: 0.0005,
  buttonPlace: 0.09,
  buttonHeight: 0.003,
  buttonSeat: 0.002,
  strapWidth: 0.012,
  strapThickness: 0.002,
} as const satisfies Changes;

/** Height of the phone's seat on the author's stick, closed. */
const OWN_SEAT = 0.01 + 0.3 + 0.02 + 0.03 - 0.002 + R.jawThickness;

/** Every tube still stands in the one before it, by at least the overlap. */
const nested = (tubes: number, overlap: number): readonly IArchetypePromise[] =>
  Array.from({ length: tubes - 1 }, (_, i) => i + 1).map(
    (index): IArchetypePromise => ({
      name: `tube ${index} keeps its hold in the one before it`,
      read: {
        type: "distance",
        from: { parts: [index === tubes - 1 ? "shaft" : `section${index}`], align: { y: "min" } },
        to: { parts: [`section${index - 1}`], align: { y: "max" } },
        along: "y",
      },
      least: overlap,
    }),
  );

const jawsApart = (distance: number): IArchetypePromise => ({
  name: `the jaws stand ${distance} m apart`,
  read: { type: "gap", from: ["lowerJaw"], to: ["upperJaw"] },
  equals: distance,
  within: 1e-6,
});

/** The hanging stick bears on the inner side of its loop. */
const wristAt = (radius: number, thickness: number): readonly IArchetypePromise[] =>
  placedAt("wristStrap", { x: 0, y: thickness / 2 - 2 * radius, z: 0 });

/** What a hand and a phone need of the selfie stick. */
export const selfieStickCases: Readonly<Record<string, IArchetypeCase>> = {
  "selfieStick-rest": {
    create: () => stick(),
    promises: [
      facingPromise("grip", "z", 0),
      facingPromise("shutterButton", "z", 0),
      facingPromise("phoneMount", "y", 0),
      facingPromise("wristStrap", "y", 0),
      partReaches("lowerJaw", "y", "max", SEAT),
      jawsApart(R.clampHeight),
      ...wristAt(R.strapRadius, 0.04 * R.strapRadius),
      ...nested(7, R.overlap),
    ],
  },
  "selfieStick-extended": {
    create: () => stick(),
    state: travelEndState("extension"),
    promises: [
      partReaches("lowerJaw", "y", "max", SEAT + R.extension),
      ...nested(7, R.overlap),
    ],
  },
  "selfieStick-clamp-tipped-forward": {
    create: () => stick(),
    state: travelEndState("clampPitch"),
    promises: [facingPromise("phoneMount", "z", 0)],
  },
  "selfieStick-clamp-tipped-back": {
    create: () => stick(),
    state: travelEndState("clampPitch", "reverse"),
    promises: [facingPromise("phoneMount", "z", 180)],
  },
  "selfieStick-clamp-open": {
    create: () => stick(),
    state: travelEndState("clampOpening"),
    promises: [jawsApart(R.clampHeight + R.clampTravel)],
  },
  "selfieStick-shutter-pressed": {
    create: () => stick(),
    state: travelEndState("shutterButton"),
    promises: [
      ...placedAt("shutterButton", {
        z: R.gripDiameter / 2 + 0.3 * R.buttonDiameter - R.buttonTravel,
      }),
      ...padPromises("shutterButtonPad", "shutterCap", "z", "max"),
    ],
  },
  "selfieStick-of-an-own-size": {
    create: () => stick(OWN),
    state: travelEndState("extension"),
    promises: [
      partReaches("lowerJaw", "y", "max", OWN_SEAT + OWN.extension),
      ...nested(OWN.tubes, OWN.overlap),
      ...placedAt("shutterButton", {
        y: OWN.buttonPlace,
        z: OWN.gripDiameter / 2 + OWN.buttonHeight,
      }),
      partReaches("clampBack", "x", "max", OWN.backWidth / 2),
      partReaches("wristStrap", "z", "max", OWN.strapWidth / 2),
      ...wristAt(R.strapRadius, OWN.strapThickness),
    ],
  },
  ...refusalCases<Changes>(stick, {
    "selfieStick-tube-pulled-out": [
      { extension: 1 },
      "Each drawn tube keeps its overlap in the one before it.",
    ],
    "selfieStick-too-few-tubes-for-its-draw": [
      { tubes: 6 },
      "Each drawn tube keeps its overlap in the one before it.",
    ],
    "selfieStick-tubes-wider-than-grip": [
      { gripDiameter: 0.02 },
      "The tubes slide inside the grip.",
    ],
    "selfieStick-more-tubes-than-fit": [
      { tubes: 12 },
      "The innermost tube is thicker than a wall.",
    ],
    "selfieStick-tubes-lost-in-grip": [
      { gripLength: 0.17 },
      "The tubes stand out of the grip.",
    ],
    "selfieStick-clamp-hits-tubes": [{ clampDepth: 0.06 }, "section0"],
    "selfieStick-sunk-button": [
      { buttonTravel: 0.005 },
      "The pressed button stays proud of the grip.",
    ],
    "selfieStick-button-against-the-tubes": [
      { buttonHeight: 0.006, buttonTravel: 0.004 },
      "The pressed button stays clear of the tubes.",
    ],
  }),
};

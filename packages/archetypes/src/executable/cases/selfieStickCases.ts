import { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { padPromises } from "./internal/padPromises";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const R = AutoMovieArchetypeSelfieStick.REFERENCE;

type Changes = Partial<Record<AutoMovieArchetypeSelfieStick.Dimension, number>>;

const stick = (changes: Changes = {}) =>
  AutoMovieArchetypeSelfieStick.create({
    location: { file: "src/executable/cases/selfieStickCases.ts", line: 15, column: 3 },
    ...R,
    ...changes,
  });

const refusal = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => stick(changes),
  refused: reason,
});

/** Height of the phone's seat on the closed stick. */
const SEAT =
  0.05 * R.gripLength +
  R.sectionLength +
  R.neckLength +
  0.9 * R.shaftDiameter +
  R.jawThickness;

/** Every tube still stands in the one before it, by at least the overlap. */
const NESTED: readonly IArchetypePromise[] = [1, 2, 3, 4, 5, 6].map(
  (index): IArchetypePromise => ({
    name: `tube ${index} keeps its hold in the one before it`,
    read: {
      type: "distance",
      from: { parts: [index === 6 ? "shaft" : `section${index}`], align: { y: "min" } },
      to: { parts: [`section${index - 1}`], align: { y: "max" } },
      along: "y",
    },
    least: R.overlap,
  }),
);

const jawsApart = (distance: number): IArchetypePromise => ({
  name: `the jaws stand ${distance} m apart`,
  read: { type: "gap", from: ["lowerJaw"], to: ["upperJaw"] },
  equals: distance,
  within: 1e-6,
});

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
      ...NESTED,
    ],
  },
  "selfieStick-extended": {
    create: () => stick(),
    state: travelEndState("extension"),
    promises: [
      partReaches("lowerJaw", "y", "max", SEAT + R.extension),
      ...NESTED,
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
  "selfieStick-tube-pulled-out": refusal(
    { extension: 1 },
    "Each drawn tube keeps its overlap in the one before it.",
  ),
  "selfieStick-tubes-wider-than-grip": refusal(
    { gripDiameter: 0.02 },
    "The tubes slide inside the grip.",
  ),
  "selfieStick-tubes-lost-in-grip": refusal(
    { gripLength: 0.17 },
    "The tubes stand out of the grip.",
  ),
  "selfieStick-clamp-hits-tubes": refusal(
    { clampDepth: 0.06 },
    "The turned clamp clears the nested tubes.",
  ),
  "selfieStick-sunk-button": refusal(
    { buttonTravel: 0.005 },
    "The pressed button stays proud of the grip.",
  ),
};

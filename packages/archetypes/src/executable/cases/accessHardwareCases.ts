import { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const { key, keycard, accessKeypad, doorbell } =
  AutoMovieArchetypeAccessHardware.REFERENCE;

type Kind = AutoMovieArchetypeAccessHardware.Kind;
type Changes = Partial<
  Record<AutoMovieArchetypeAccessHardware.Dimension, number>
>;

const hardware = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypeAccessHardware.create({
    location: { file: "src/executable/cases/accessHardwareCases.ts", line: 19, column: 3 },
    kind,
    ...AutoMovieArchetypeAccessHardware.REFERENCE[kind],
    ...changes,
  });

const refusal = (
  kind: Kind,
  changes: Changes,
  reason: string,
): IArchetypeCase => ({
  create: () => hardware(kind, changes),
  refused: reason,
});

const KEY_FACE = accessKeypad.plateDepth + 0.2 * accessKeypad.keySize;
const BELL_FACE = doorbell.plateDepth + doorbell.buttonDepth;

/** One key goes in alone. */
const keyed = (joint: string, still: string): IArchetypeCase => ({
  create: () => hardware("accessKeypad"),
  state: travelEndState(joint),
  promises: [
    partReaches(`${joint}Cap`, "z", "max", KEY_FACE - accessKeypad.travel),
    partReaches(`${still}Cap`, "z", "max", KEY_FACE),
  ],
});

/** What a hand and a door need of the access hardware. */
export const accessHardwareCases: Readonly<Record<string, IArchetypeCase>> = {
  "accessHardware-key": {
    create: () => hardware("key"),
    promises: [
      RESTING_PROMISE,
      facingPromise("bladeTip", "x", 0),
      facingPromise("bowGrip", "y", 0),
      ...placedAt("bladeTip", {
        x: key.bowSize / 2 + key.bladeLength,
        z: 0,
      }),
      partReaches("bow", "x", "min", -key.bowSize / 2),
      partReaches("blade", "x", "max", key.bowSize / 2 + key.bladeLength),
    ],
  },
  "accessHardware-keycard": {
    create: () => hardware("keycard"),
    promises: [
      RESTING_PROMISE,
      facingPromise("tapFace", "y", 0),
      facingPromise("pinch", "x", 180),
      partReaches("card", "x", "max", keycard.cardWidth / 2),
      partReaches("card", "z", "max", keycard.cardHeight / 2),
      ...placedAt("tapFace", { y: keycard.cardThickness }),
    ],
  },
  "accessHardware-keypad": {
    create: () => hardware("accessKeypad"),
    promises: [
      facingPromise("cardZone", "z", 0),
      facingPromise("mountPlane", "z", 180),
      facingPromise("keys5", "z", 0),
      partReaches("plate", "z", "min", 0),
      ...placedAt("keys1", {
        x: -accessKeypad.keyPitch,
        y: accessKeypad.keyPitch,
        z: KEY_FACE,
      }),
      ...placedAt("enterKey", {
        x: accessKeypad.keyPitch,
        y: -2 * accessKeypad.keyPitch,
      }),
      {
        name: "the card reader lies above the top row of keys",
        read: { type: "gap", from: ["cardReader"], to: ["keys2Cap"] },
        least: 0.002,
      },
    ],
  },
  "accessHardware-doorbell": {
    create: () => hardware("doorbell"),
    promises: [
      facingPromise("button", "z", 0),
      facingPromise("mountPlane", "z", 180),
      partReaches("plate", "z", "min", 0),
      partReaches("buttonCap", "z", "max", BELL_FACE),
      ...placedAt("button", { x: 0, y: 0, z: BELL_FACE }),
    ],
  },
  "accessHardware-keypad-pressed": keyed("enterKey", "keys0"),
  "accessHardware-keypad-first-key-pressed": keyed("keys1", "keys2"),
  "accessHardware-doorbell-pressed": {
    create: () => hardware("doorbell"),
    state: travelEndState("button"),
    promises: [
      partReaches("buttonCap", "z", "max", BELL_FACE - doorbell.travel),
    ],
  },
  "accessHardware-card-size-on-key": refusal(
    "key",
    { cardWidth: 0.09 },
    OTHER_KIND_REASON,
  ),
  "accessHardware-blade-wider-than-bow": refusal(
    "key",
    { bladeWidth: 0.02 },
    "The blade is narrower than the bow.",
  ),
  "accessHardware-keys-touching": refusal(
    "accessKeypad",
    { keyPitch: 0.019 },
    "Neighbouring keys stand apart.",
  ),
  "accessHardware-keys-off-the-side": refusal(
    "accessKeypad",
    { plateWidth: 0.06 },
    "Three columns of keys fit the plate.",
  ),
  "accessHardware-reader-off-the-top": refusal(
    "accessKeypad",
    { plateHeight: 0.11 },
    "Four rows of keys and the card zone fit the plate.",
  ),
  "accessHardware-key-sunk": refusal(
    "accessKeypad",
    { travel: 0.005 },
    "A pressed key stays proud of the plate.",
  ),
  "accessHardware-bell-too-wide": refusal(
    "doorbell",
    { plateWidth: 0.025 },
    "The button and its collar fit across the plate.",
  ),
  "accessHardware-bell-too-tall": refusal(
    "doorbell",
    { plateHeight: 0.025 },
    "The button and its collar fit up the plate.",
  ),
  "accessHardware-bell-sunk": refusal(
    "doorbell",
    { travel: 0.008 },
    "The pressed button stays proud of the plate.",
  ),
};

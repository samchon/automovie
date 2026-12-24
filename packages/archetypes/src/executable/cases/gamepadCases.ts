import { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";

const G = AutoMovieArchetypeGamepad.REFERENCE;

type Changes = Partial<Record<AutoMovieArchetypeGamepad.Dimension, number>>;
/** A larger controller of an author's own, with its controls placed by hand. */
const OWN = {
  width: 0.16,
  bodyDepth: 0.075,
  bodyHeight: 0.04,
  gripDiameter: 0.04,
  gripLength: 0.07,
  stickDiameter: 0.02,
  stickHeight: 0.014,
  stickSpread: 0.064,
  stickTilt: 18,
  dPadSize: 0.024,
  buttonDiameter: 0.01,
  buttonTravel: 0.0025,
  controlSpread: 0.05,
  triggerWidth: 0.03,
  triggerLength: 0.02,
  triggerTravel: 15,
  mass: 0.28,
  stickBack: 0.017,
  controlAhead: 0.012,
  triggerHeight: 0.012,
} as const satisfies Record<AutoMovieArchetypeGamepad.Dimension, number>;

const gamepad = (changes: Changes = {}) =>
  AutoMovieArchetypeGamepad.create({
    location: { file: "src/executable/cases/gamepadCases.ts", line: 15, column: 3 },
    ...G,
    ...changes,
  });

const fault = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => gamepad(changes),
  faults: reason,
});

const KEY_TOP = 1.12 * G.bodyHeight;
const TILT = (G.stickTilt * Math.PI) / 180;
/** From a stick's pivot to the pad on its cap. */
const STICK = 1.25 * G.stickHeight;

/** A stick held over at one end stands its length to that side of its pivot. */
const tilted = (
  joint: "leftStickPitch" | "leftStickRoll" | "rightStickPitch" | "rightStickRoll",
  end: "travel" | "reverse",
): IArchetypeCase => {
  const left = joint.startsWith("left");
  const lean = (end === "travel" ? 1 : -1) * STICK * Math.sin(TILT);
  const pitch = joint.endsWith("Pitch");
  return {
    create: () => gamepad(),
    state: travelEndState(joint, end),
    promises: placedAt(left ? "leftStick" : "rightStick", {
      x: (left ? 0.5 : -0.5) * G.stickSpread - (pitch ? 0 : lean),
      y: G.bodyHeight + STICK * Math.cos(TILT),
      z: -0.2 * G.bodyDepth + (pitch ? lean : 0),
    }),
  };
};

/** One key goes down alone; the key across from it stays up. */
const pressed = (
  joint: string,
  part: string,
  still: string,
): IArchetypeCase => ({
  create: () => gamepad(),
  state: travelEndState(joint),
  promises: [
    partReaches(part, "y", "max", KEY_TOP - G.buttonTravel),
    partReaches(still, "y", "max", KEY_TOP),
  ],
});

/** A pulled trigger brings its face down by the arc about its root. */
const pulled = (side: "left" | "right"): IArchetypeCase => {
  const angle = (G.triggerTravel * Math.PI) / 180;
  const ahead = 0.6 * G.triggerLength;
  const above = 0.14 * G.bodyHeight;
  return {
    create: () => gamepad(),
    state: travelEndState(`${side}Trigger`),
    promises: [
      ...placedAt(`${side}TriggerFace`, {
        y:
          0.6 * G.bodyHeight +
          above * Math.cos(angle) -
          ahead * Math.sin(angle),
        z:
          0.44 * G.bodyDepth +
          ahead * Math.cos(angle) +
          above * Math.sin(angle),
      }),
      {
        name: "the pulled trigger stays off the table",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: [`${side}TriggerLever`], align: { y: "min" } },
          along: "y",
        },
        least: 0.002,
      },
    ],
  };
};

/** What two hands need of the game controller. */
export const gamepadCases: Readonly<Record<string, IArchetypeCase>> = {
  "gamepad-rest": {
    create: () => gamepad(),
    promises: [
      RESTING_PROMISE,
      facingPromise("dPad", "y", 0),
      facingPromise("faceButtons", "y", 0),
      facingPromise("leftTriggerFace", "y", 0),
      spanPromise("x", "width"),
      partReaches("leftHandle", "y", "min", 0, 5e-4),
      partReaches("dPadUpKey", "y", "max", KEY_TOP),
      ...placedAt("leftStick", {
        x: G.stickSpread / 2,
        y: G.bodyHeight + STICK,
        z: -0.2 * G.bodyDepth,
      }),
      {
        name: "the d-pad's up arm lies nearer the triggers than its down arm",
        read: {
          type: "distance",
          from: { site: "dPadDown" },
          to: { site: "dPadUp" },
          along: "z",
        },
        equals: 0.66 * G.dPadSize,
        within: 1e-9,
      },
    ],
  },
  "gamepad-own-sizes": {
    create: () => gamepad(OWN),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      ...placedAt("rightStick", {
        x: -OWN.stickSpread / 2,
        y: OWN.bodyHeight + 1.25 * OWN.stickHeight,
        z: -OWN.stickBack,
      }),
      ...placedAt("dPad", { x: OWN.controlSpread, z: OWN.controlAhead }),
      ...placedAt("faceButtons", { x: -OWN.controlSpread, z: OWN.controlAhead }),
      ...placedAt("leftTriggerFace", {
        y: 0.56 * OWN.bodyHeight + 0.5 * OWN.triggerHeight,
        z: 0.44 * OWN.bodyDepth + 0.6 * OWN.triggerLength,
      }),
      {
        name: "the stick's opening keeps off the d-pad",
        read: { type: "gap", from: ["leftRing"], to: ["dPadDownKey"] },
        least: 1e-4,
      },
    ],
  },
  "gamepad-own-build": {
    create: () =>
      AutoMovieArchetypeGamepad.create({
        location: { file: "src/executable/cases/gamepadCases.ts", line: 186, column: 7 },
        ...G,
        build: { key: 0.2, armGap: 0.03, cap: 0.5, buttonSpread: 1 },
      }),
    promises: [
      RESTING_PROMISE,
      partReaches("dPadUpKey", "y", "max", 1.2 * G.bodyHeight),
      partReaches("leftCap", "y", "max", G.bodyHeight + 1.5 * G.stickHeight),
    ],
  },
  "gamepad-left-stick-pushed": tilted("leftStickPitch", "travel"),
  "gamepad-left-stick-pulled": tilted("leftStickPitch", "reverse"),
  "gamepad-right-stick-rolled": tilted("rightStickRoll", "travel"),
  "gamepad-right-stick-rolled-back": tilted("rightStickRoll", "reverse"),
  "gamepad-left-trigger-pulled": pulled("left"),
  "gamepad-right-trigger-pulled": pulled("right"),
  "gamepad-d-pad-up-pressed": pressed("dPadUp", "dPadUpKey", "dPadDownKey"),
  "gamepad-d-pad-down-pressed": pressed("dPadDown", "dPadDownKey", "dPadUpKey"),
  "gamepad-d-pad-left-pressed": pressed(
    "dPadLeft",
    "dPadLeftKey",
    "dPadRightKey",
  ),
  "gamepad-d-pad-right-pressed": pressed(
    "dPadRight",
    "dPadRightKey",
    "dPadLeftKey",
  ),
  "gamepad-north-pressed": pressed(
    "buttonNorth",
    "buttonNorthCap",
    "buttonSouthCap",
  ),
  "gamepad-south-pressed": pressed(
    "buttonSouth",
    "buttonSouthCap",
    "buttonNorthCap",
  ),
  "gamepad-west-pressed": pressed(
    "buttonWest",
    "buttonWestCap",
    "buttonEastCap",
  ),
  "gamepad-east-pressed": pressed(
    "buttonEast",
    "buttonEastCap",
    "buttonWestCap",
  ),
  "gamepad-sticks-wider-than-body": fault(
    { stickSpread: 0.2 },
    "leftRing stands",
  ),
  "gamepad-d-pad-off-body": fault(
    { dPadSize: 0.05 },
    "The d-pad lies on the body.",
  ),
  "gamepad-buttons-off-body": fault(
    { buttonDiameter: 0.02 },
    "The face buttons lie on the body.",
  ),
  "gamepad-controls-overlap": fault(
    { controlSpread: 0.01 },
    "Key enters",
  ),
  "gamepad-d-pad-over-front-edge": fault(
    { controlAhead: 0.02 },
    "The d-pad lies behind the front edge.",
  ),
  "gamepad-buttons-over-front-edge": fault(
    { controlAhead: 0.018 },
    "The face buttons lie behind the front edge.",
  ),
  "gamepad-stick-on-d-pad": fault(
    { stickSpread: 0.08, dPadSize: 0.028 },
    "leftRing enters",
  ),
  "gamepad-stick-on-buttons": fault(
    { stickSpread: 0.085, buttonDiameter: 0.009 },
    "rightRing enters",
  ),
  "gamepad-sunk-button": fault(
    { buttonTravel: 0.005 },
    "A pressed button stays proud of the body.",
  ),
  "gamepad-low-stick": fault(
    { stickHeight: 0.004 },
    "leftCap enters",
  ),
  "gamepad-far-tilt": fault(
    { stickTilt: 45 },
    "leftCap enters",
  ),
  "gamepad-wide-triggers": fault(
    { triggerWidth: 0.06 },
    "leftTriggerLever enters",
  ),
};

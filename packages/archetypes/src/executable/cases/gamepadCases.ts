import { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";

const G = AutoMovieArchetypeGamepad.REFERENCE;

type Changes = Partial<
  Record<AutoMovieArchetypeGamepad.AuthoredDimension, number>
>;

const gamepad = (changes: Changes = {}) =>
  AutoMovieArchetypeGamepad.create({
    location: { file: "src/executable/cases/gamepadCases.ts", line: 15, column: 3 },
    ...G,
    ...changes,
  });

const refusal = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => gamepad(changes),
  refused: reason,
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
  "gamepad-sticks-wider-than-body": refusal(
    { stickSpread: 0.2 },
    "The sticks stand on the body.",
  ),
  "gamepad-d-pad-off-body": refusal(
    { dPadSize: 0.05 },
    "The d-pad lies on the body.",
  ),
  "gamepad-buttons-off-body": refusal(
    { buttonDiameter: 0.02 },
    "The face buttons lie on the body.",
  ),
  "gamepad-controls-overlap": refusal(
    { controlSpread: 0.01 },
    "The d-pad and the buttons stand apart.",
  ),
  "gamepad-stick-on-d-pad": refusal(
    { stickSpread: 0.08, dPadSize: 0.028 },
    "The left stick stands clear of the d-pad.",
  ),
  "gamepad-stick-on-buttons": refusal(
    { stickSpread: 0.085, buttonDiameter: 0.009 },
    "The right stick stands clear of the buttons.",
  ),
  "gamepad-sunk-button": refusal(
    { buttonTravel: 0.005 },
    "A pressed button stays proud of the body.",
  ),
  "gamepad-low-stick": refusal(
    { stickHeight: 0.007 },
    "A tilted stick's cap stays above the keys.",
  ),
  "gamepad-far-tilt": refusal(
    { stickTilt: 45 },
    "A tilted stick's cap stays above the keys.",
  ),
  "gamepad-wide-triggers": refusal(
    { triggerWidth: 0.06 },
    "The two triggers stand side by side.",
  ),
};

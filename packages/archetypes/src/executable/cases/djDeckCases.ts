import { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { siteOnTop } from "./internal/siteOnTop";
import { travelEndState } from "./internal/travelEndState";

const D = AutoMovieArchetypeDjDeck.REFERENCE;

type Changes = Partial<Record<AutoMovieArchetypeDjDeck.Dimension, number>>;
type End = "travel" | "reverse";

const deck = (changes: Changes = {}) =>
  AutoMovieArchetypeDjDeck.create({
    location: { file: "src/executable/cases/djDeckCases.ts", line: 17, column: 3 },
    ...D,
    ...changes,
  });

const refusal = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => deck(changes),
  refused: reason,
});

const MIXER = 0.06 * D.width;
const PLATTER = 0.32 * D.width;

/** The mark stands to one side of its knob by the knob's arc. */
const turned = (
  band: "High" | "Mid" | "Low",
  row: number,
  end: End,
): IArchetypeCase => {
  const angle =
    ((end === "travel" ? D.knobTravel : -D.knobTravel) * Math.PI) / 180;
  const radius = 0.24 * D.knobDiameter;
  return {
    create: () => deck(),
    state: travelEndState(`eq${band}Left`, end),
    promises: [
      partReaches(
        `eq${band}LeftMark`,
        "x",
        "center",
        -MIXER - radius * Math.sin(angle),
        1e-6,
      ),
      partReaches(
        `eq${band}LeftMark`,
        "z",
        "center",
        row * D.depth - radius * Math.cos(angle),
        1e-6,
      ),
    ],
  };
};

/** A fader stands half its travel from its middle; its stem keeps the slot. */
const slid = (
  fader: "crossfader" | "channelFaderLeft" | "channelFaderRight",
  end: End,
): IArchetypeCase => {
  const sideways = fader === "crossfader";
  const shift = (end === "travel" ? 0.5 : -0.5) * D.faderTravel;
  return {
    create: () => deck(),
    state: travelEndState(fader, end),
    promises: [
      partReaches(
        `${fader}Cap`,
        sideways ? "x" : "z",
        "center",
        sideways ? shift : 0.15 * D.depth - shift,
      ),
      {
        name: `the ${fader}'s stem clears the end of its slot`,
        read: { type: "gap", from: [`${fader}Stem`], to: ["deck"] },
        least: 0.0005,
      },
    ],
  };
};

const pressed = (cue: "cueLeft" | "cueRight"): IArchetypeCase => ({
  create: () => deck(),
  state: travelEndState(cue),
  promises: [
    partReaches(`${cue}Cap`, "y", "max", D.height + 0.5 * D.buttonTravel),
    partReaches(`${cue}Cap`, "y", "min", 0.9 * D.height),
  ],
});

/** A quarter turn carries a platter's mark from the back to the left. */
const spun = (
  platter: "leftPlatter" | "rightPlatter",
  part: string,
  x: number,
): IArchetypeCase => ({
  create: () => deck(),
  state: { [platter]: 90 },
  promises: [
    partReaches(part, "x", "center", x - 0.36 * D.platterDiameter, 1e-6),
    partReaches(part, "z", "center", -0.1 * D.depth, 1e-6),
  ],
});

const apart = (left: string, right: string, least: number): IArchetypePromise => ({
  name: `a finger reaches between ${left} and ${right}`,
  read: { type: "gap", from: [left], to: [right] },
  least,
});

/** What a DJ needs of the console. */
export const djDeckCases: Readonly<Record<string, IArchetypeCase>> = {
  "djDeck-rest": {
    create: () => deck(),
    promises: [
      RESTING_PROMISE,
      partReaches("console", "x", "max", D.width / 2),
      partReaches("deck", "y", "max", D.height),
      facingPromise("eqKnobs", "y", 0),
      facingPromise("cueButtons", "y", 0),
      siteOnTop("eqKnobs", "eqMidLeftKnob"),
      siteOnTop("cueButtons", "cueLeftCap"),
      ...placedAt("leftPlatter", { x: -PLATTER, z: -0.1 * D.depth }),
      ...placedAt("rightPlatter", { x: PLATTER, z: -0.1 * D.depth }),
      apart("eqHighLeftKnob", "eqMidLeftKnob", 0.015),
      apart("eqLowLeftKnob", "eqLowRightKnob", 0.015),
      apart("platterRimLeft", "cueLeftCap", 0.015),
      {
        name: "the platter turns clear of the deck",
        read: { type: "gap", from: ["platterLeft"], to: ["deck"] },
        least: 0.001,
      },
    ],
  },
  "djDeck-left-platter": spun("leftPlatter", "platterMarkLeft", -PLATTER),
  "djDeck-right-platter": spun("rightPlatter", "platterMarkRight", PLATTER),
  "djDeck-crossfader": slid("crossfader", "reverse"),
  "djDeck-crossfader-right": slid("crossfader", "travel"),
  "djDeck-left-channel-up": slid("channelFaderLeft", "travel"),
  "djDeck-left-channel-down": slid("channelFaderLeft", "reverse"),
  "djDeck-right-channel-up": slid("channelFaderRight", "travel"),
  "djDeck-right-channel-down": slid("channelFaderRight", "reverse"),
  "djDeck-high-turned": turned("High", -0.36, "travel"),
  "djDeck-high-turned-back": turned("High", -0.36, "reverse"),
  "djDeck-mid-turned": turned("Mid", -0.24, "travel"),
  "djDeck-mid-turned-back": turned("Mid", -0.24, "reverse"),
  "djDeck-low-turned": turned("Low", -0.12, "travel"),
  "djDeck-low-turned-back": turned("Low", -0.12, "reverse"),
  "djDeck-cue": pressed("cueLeft"),
  "djDeck-right-cue": pressed("cueRight"),
  "djDeck-crowded": refusal(
    { platterDiameter: 0.6 },
    "The platters fit beside the faders.",
  ),
  "djDeck-wide-knobs": refusal(
    { knobDiameter: 0.15 },
    "The platters fit beside the knobs.",
  ),
  "djDeck-platters-over-the-side": refusal(
    { platterDiameter: 0.23 },
    "The platters lie within the console's width.",
  ),
  "djDeck-shallow": refusal(
    { depth: 0.25 },
    "The platters fit the console's depth.",
  ),
  "djDeck-cue-under-platter": refusal(
    { buttonSize: 0.07 },
    "The cue buttons lie in front of the platters.",
  ),
  "djDeck-crowded-knobs": refusal(
    { knobDiameter: 0.03 },
    "Fingers reach between neighbouring knobs.",
  ),
  "djDeck-long-faders": refusal(
    { faderTravel: 0.15 },
    "The channel faders' travel stays in front of the knobs.",
  ),
  "djDeck-channel-meets-crossfader": refusal(
    { faderTravel: 0.13 },
    "The crossfader lies in front of the channel faders.",
  ),
  "djDeck-deep-button": refusal(
    { buttonTravel: 0.005 },
    "A pressed button stays in the deck.",
  ),
  "djDeck-endless-knob": refusal(
    { knobTravel: 180 },
    "A knob stops before it meets its other end.",
  ),
};

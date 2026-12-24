import { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";

const { BUILD, REFERENCE } = AutoMovieArchetypePaymentHardware;
const { paymentCard: C, cardTerminal: T } = REFERENCE;

type Kind = AutoMovieArchetypePaymentHardware.Kind;
type Build = AutoMovieArchetypePaymentHardware.IBuild;
type Changes = Partial<
  Record<AutoMovieArchetypePaymentHardware.Dimension, number>
> & { build?: Partial<Build> };

const hardware = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypePaymentHardware.create({
    location: { file: "src/executable/cases/paymentHardwareCases.ts", line: 23, column: 3 },
    kind,
    ...REFERENCE[kind],
    ...changes,
  });

/** A smaller and thicker card of an author's own, with a larger chip. */
const TAG = { width: 0.07, height: 0.045, thickness: 0.001, mass: 0.004 } as const;
const TAG_BUILD: Partial<Build> = {
  film: 0.12,
  corner: 0.1,
  chip: { x: -0.3, y: 0.05, width: 0.17, height: 0.25 },
};

/** A larger terminal of an author's own, with a wider swipe slot. */
const WIDE = {
  width: 0.09, depth: 0.2, height: 0.04, keySize: 0.015, keyPitch: 0.021, travel: 0.0015,
  slotWidth: 0.058, mass: 0.42,
} as const;
const WIDE_BUILD: Partial<Build> = {
  deck: 0.88,
  swipeGap: 0.05,
  screen: { x: 0, y: 0.15, width: 0.8, height: 0.24 },
  keyHeight: 3,
};

const cardPromises = (size: typeof TAG | typeof C): readonly IArchetypePromise[] => [
  RESTING_PROMISE,
  MASS_PROMISE,
  facingPromise("chipEnd", "x", 180),
  facingPromise("grip", "x", 0),
  facingPromise("tapFace", "y", 0),
  facingPromise("magstripe", "y", 180),
  partReaches("card", "x", "min", -size.width / 2),
  partReaches("card", "z", "max", size.height / 2),
  partReaches("chip", "y", "max", size.thickness),
  partReaches("front", "y", "max", size.thickness),
  partReaches("magstripe", "y", "min", 0),
  partReaches("back", "y", "min", 0),
];

const terminalPromises = (
  size: typeof WIDE | typeof T,
  build: Build,
): readonly IArchetypePromise[] => [
  RESTING_PROMISE,
  MASS_PROMISE,
  facingPromise("tapZone", "y", 0),
  facingPromise("chipSlot", "z", 0),
  facingPromise("swipeSlot", "y", 0),
  facingPromise("receiptSlot", "y", 0),
  partReaches("deck", "y", "max", size.height),
  partReaches("base", "x", "max", size.width / 2),
  partReaches("base", "z", "max", size.depth / 2),
  partReaches("keypad", "y", "max", size.height + size.travel),
  ...placedAt("pin1", {
    x: ((build.deck - 1) / 2) * size.width - size.keyPitch,
    y: size.height + build.keyHeight * size.travel,
    z: size.depth / 2 - 4 * size.keyPitch,
  }),
  {
    name: "a card slides in between the base and the deck",
    read: { type: "gap", from: ["base"], to: ["deck"] },
    equals: build.chipGap * size.height,
    within: 1e-6,
  },
  {
    name: "a card swipes between the deck and the rail",
    read: { type: "gap", from: ["deck"], to: ["swipeRail"] },
    equals: build.swipeGap * size.width,
    within: 1e-6,
  },
  {
    name: "the receipt comes up between the deck and the paper cover",
    read: { type: "gap", from: ["deck"], to: ["paperCover", "tearBar"] },
    least: 0.002,
  },
  {
    name: "the top row of keys clears the screen",
    read: { type: "gap", from: ["pin2Cap"], to: ["screen"] },
    least: 0.002,
  },
];

const KEY_TOP = T.height + BUILD.keyHeight * T.travel;

/** One key goes down alone. */
const keyed = (joint: string, still: string): IArchetypeCase => ({
  create: () => hardware("cardTerminal"),
  state: travelEndState(joint),
  promises: [
    partReaches(`${joint}Cap`, "y", "max", KEY_TOP - T.travel),
    partReaches(`${still}Cap`, "y", "max", KEY_TOP),
  ],
});

/** What a hand and a counter need of the payment hardware. */
export const paymentHardwareCases: Readonly<Record<string, IArchetypeCase>> = {
  "paymentHardware-card": {
    create: () => hardware("paymentCard"),
    promises: cardPromises(C),
  },
  "paymentHardware-card-of-other-sizes": {
    create: () => hardware("paymentCard", { ...TAG, build: TAG_BUILD }),
    promises: cardPromises(TAG),
  },
  "paymentHardware-terminal": {
    create: () => hardware("cardTerminal"),
    promises: terminalPromises(T, BUILD),
  },
  "paymentHardware-terminal-of-other-sizes": {
    create: () => hardware("cardTerminal", { ...WIDE, build: WIDE_BUILD }),
    promises: terminalPromises(WIDE, { ...BUILD, ...WIDE_BUILD }),
  },
  "paymentHardware-terminal-pressed": keyed("pinEnter", "pin0"),
  "paymentHardware-terminal-first-key-pressed": keyed("pin1", "pin2"),
  ...refusalCases((changes: Changes) => hardware("cardTerminal", changes), {
    "paymentHardware-keys-too-deep": [{ depth: 0.15 }, "keypad enters"],
    "paymentHardware-keys-touching": [{ keyPitch: 0.015 }, "pin1Cap stands"],
    "paymentHardware-keys-too-wide": [{ keyPitch: 0.029 }, "keypad reaches"],
    "paymentHardware-slot-too-wide": [
      { slotWidth: 0.078 },
      "The chip slot has a wall on each side.",
    ],
    "paymentHardware-slot-too-narrow": [
      { slotWidth: 0.05 },
      "A card's short side enters the chip slot.",
    ],
  }),
  "paymentHardware-card-with-keys": {
    create: () => hardware("paymentCard", { keySize: 0.01 }),
    refused: OTHER_KIND_REASON,
  },
};

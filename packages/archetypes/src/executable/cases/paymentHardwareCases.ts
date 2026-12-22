import { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const { paymentCard: C, cardTerminal: T } =
  AutoMovieArchetypePaymentHardware.REFERENCE;

type Kind = AutoMovieArchetypePaymentHardware.Kind;
type Changes = Partial<
  Record<AutoMovieArchetypePaymentHardware.Dimension, number>
>;

const hardware = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypePaymentHardware.create({
    location: { file: "src/executable/cases/paymentHardwareCases.ts", line: 19, column: 3 },
    kind,
    ...AutoMovieArchetypePaymentHardware.REFERENCE[kind],
    ...changes,
  });

const refusal = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => hardware("cardTerminal", changes),
  refused: reason,
});

const KEY_TOP = T.height + 2.5 * T.travel;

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
    promises: [
      RESTING_PROMISE,
      facingPromise("chipEnd", "x", 180),
      facingPromise("grip", "x", 0),
      facingPromise("tapFace", "y", 0),
      facingPromise("magstripe", "y", 180),
      partReaches("card", "x", "min", -C.width / 2),
      partReaches("card", "z", "max", C.height / 2),
      partReaches("chip", "y", "max", C.thickness),
      partReaches("front", "y", "max", C.thickness),
      partReaches("magstripe", "y", "min", 0),
      partReaches("back", "y", "min", 0),
    ],
  },
  "paymentHardware-terminal": {
    create: () => hardware("cardTerminal"),
    promises: [
      RESTING_PROMISE,
      facingPromise("tapZone", "y", 0),
      facingPromise("chipSlot", "z", 0),
      facingPromise("swipeSlot", "y", 0),
      facingPromise("receiptSlot", "y", 0),
      partReaches("deck", "y", "max", T.height),
      partReaches("base", "x", "max", T.width / 2),
      partReaches("base", "z", "max", T.depth / 2),
      ...placedAt("pin1", {
        x: -0.05 * T.width - T.keyPitch,
        y: KEY_TOP,
        z: T.depth / 2 - 4 * T.keyPitch,
      }),
      {
        name: "a card slides in between the base and the deck",
        read: { type: "gap", from: ["base"], to: ["deck"] },
        least: 0.002,
      },
      {
        name: "a card swipes between the deck and the rail",
        read: { type: "gap", from: ["deck"], to: ["swipeRail"] },
        least: 0.002,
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
    ],
  },
  "paymentHardware-terminal-pressed": keyed("pinEnter", "pin0"),
  "paymentHardware-terminal-first-key-pressed": keyed("pin1", "pin2"),
  "paymentHardware-keys-too-deep": refusal(
    { depth: 0.15 },
    "Four rows of keys fit in front of the screen.",
  ),
  "paymentHardware-keys-touching": refusal(
    { keyPitch: 0.015 },
    "Neighbouring keys stand apart.",
  ),
  "paymentHardware-keys-too-wide": refusal(
    { keyPitch: 0.029 },
    "Three columns of keys fit beside the swipe slot.",
  ),
  "paymentHardware-slot-too-wide": refusal(
    { slotWidth: 0.078 },
    "The chip slot has a wall on each side.",
  ),
  "paymentHardware-slot-too-narrow": refusal(
    { slotWidth: 0.05 },
    "A card's short side enters the chip slot.",
  ),
  "paymentHardware-card-with-keys": {
    create: () => hardware("paymentCard", { keySize: 0.01 }),
    refused: OTHER_KIND_REASON,
  },
};

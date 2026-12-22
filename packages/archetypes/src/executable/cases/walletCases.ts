import { AutoMovieArchetypeWallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const W = AutoMovieArchetypeWallet.REFERENCE;

type Changes = Partial<
  Omit<AutoMovieArchetypeWallet.IParams, "location" | "id">
>;

const wallet = (changes: Changes = {}) =>
  AutoMovieArchetypeWallet.create({
    location: { file: "src/executable/cases/walletCases.ts", line: 17, column: 3 },
    ...W,
    ...changes,
  });

const refusal = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => wallet(changes),
  refused: reason,
});

/** The upper leaf's edge stands this many degrees open about the fold. */
const openedTo = (degrees: number): IArchetypePromise[] => {
  const angle = (degrees * Math.PI) / 180;
  const reach = W.width - 0.12 * W.thickness;
  const above = 0.225 * W.thickness;
  return placedAt("flapRight", {
    x:
      0.12 * W.thickness -
      W.width / 2 +
      reach * Math.cos(angle) -
      above * Math.sin(angle),
    y:
      0.55 * W.thickness + reach * Math.sin(angle) + above * Math.cos(angle),
  });
};

/** What two hands and a pocket need of the wallet. */
export const walletCases: Readonly<Record<string, IArchetypeCase>> = {
  "wallet-closed": {
    create: () => wallet(),
    promises: [
      RESTING_PROMISE,
      facingPromise("billSlot", "z", 0),
      facingPromise("cardSlot", "z", 0),
      facingPromise("spine", "x", 180),
      facingPromise("flapRight", "x", 0),
      partReaches("spineHide", "x", "min", -W.width / 2),
      partReaches("lowerLeaf", "x", "max", W.width / 2),
      partReaches("upperLeaf", "y", "max", W.thickness),
      ...openedTo(0),
      {
        name: "a bank card's thickness lies between the pocket and the liner",
        read: { type: "gap", from: ["liner"], to: ["cardPocket"] },
        least: 0.00076,
      },
      {
        name: "a banknote lies between the hide and the liner",
        read: { type: "gap", from: ["lowerLeaf"], to: ["liner"] },
        least: 0.001,
      },
    ],
  },
  "wallet-open": {
    create: () => wallet(),
    state: travelEndState("foldHinge"),
    promises: [
      ...openedTo(W.foldTravel),
      {
        name: "the open wallet uncovers the card pocket",
        read: {
          type: "distance",
          from: { parts: ["upperLeaf"], align: { x: "max" } },
          to: { parts: ["cardPocket"], align: { x: "min" } },
          along: "x",
        },
        least: 0,
      },
    ],
  },
  "wallet-laid-open": {
    create: () => wallet({ openAngle: 90 }),
    promises: openedTo(90),
  },
  "wallet-laid-open-shut-again": {
    create: () => wallet({ openAngle: 90 }),
    state: travelEndState("foldHinge", "reverse"),
    promises: openedTo(0),
  },
  "wallet-narrower-than-a-card": refusal(
    { width: 0.1 },
    "A bank card lies across the card pocket.",
  ),
  "wallet-pocket-too-tight": refusal(
    { thickness: 0.012 },
    "A bank card slides into the card pocket.",
  ),
  "wallet-open-past-its-fold": refusal(
    { openAngle: 178 },
    "The wallet lies open no wider than its fold allows.",
  ),
};

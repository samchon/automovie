import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeWallet } from "../../templates/props/AutoMovieArchetypeWallet";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";

const W = AutoMovieArchetypeWallet.REFERENCE;

type Changes = Partial<
  Omit<AutoMovieArchetypeWallet.IParams, "location" | "id">
>;

const wallet = (changes: Changes = {}) =>
  AutoMovieArchetypeWallet.part({
    ...W,
    ...changes,
    kg: changes.mass ?? W.mass,
  });

/** A thicker wallet of an author's sizes that opens flat; not measured. */
const OWN = {
  width: 0.125,
  height: 0.095,
  thickness: 0.02,
  foldTravel: 180,
  mass: 0.11,
  leather: 0.0012,
  cardGap: 0.0015,
  seam: 0.003,
  corner: 0.004,
  pocketWidth: 0.1,
  pocketHeight: 0.05,
  pocketDrop: 0.02,
  bevel: 0.0003,
} as const satisfies Changes;

/** Thickness of the leather of the reference and its room for a card. */
const LEATHER = 0.08 * W.thickness;
const CARD_GAP = 0.05 * W.thickness;

/**
 * The upper leaf's edge once the leaves stand this many degrees apart: the spine
 * has turned by half of it about its lower inner edge, and the leaf by all of it
 * about the spine's upper one.
 */
const openedTo = (degrees: number): IArchetypePromise[] => {
  const angle = (degrees * Math.PI) / 180;
  const spine = W.thickness - 2 * LEATHER;
  const reach = W.width - LEATHER;
  const edge = W.thickness / 2 - LEATHER - CARD_GAP;
  const above = LEATHER - edge / 2;
  return placedAt("rightFlap", {
    x:
      LEATHER -
      W.width / 2 -
      spine * AutoMovieGeometryMath.sin(angle / 2) +
      reach * AutoMovieGeometryMath.cos(angle) -
      above * AutoMovieGeometryMath.sin(angle),
    y:
      LEATHER +
      spine * AutoMovieGeometryMath.cos(angle / 2) +
      reach * AutoMovieGeometryMath.sin(angle) +
      above * AutoMovieGeometryMath.cos(angle),
  });
};

/** What a bank card and a banknote need of both leaves. */
const holds = (card: number, note: number): readonly IArchetypePromise[] => [
  ...(
    [
      ["liner", "cardPocket"],
      ["upperLiner", "upperCardPocket"],
    ] as const
  ).map(([liner, pocket]): IArchetypePromise => ({
    name: `a bank card slides between ${liner} and ${pocket}`,
    read: { type: "gap", from: [liner], to: [pocket] },
    least: card,
  })),
  ...(
    [
      ["lowerLeaf", "liner"],
      ["upperLeaf", "upperLiner"],
    ] as const
  ).map(([hide, liner]): IArchetypePromise => ({
    name: `a banknote lies between ${hide} and ${liner}`,
    read: { type: "gap", from: [hide], to: [liner] },
    least: note,
  })),
];

/** What two hands and a pocket need of the wallet. */
export const walletCases: Readonly<Record<string, IArchetypeCase>> = {
  "wallet-closed": {
    create: () => wallet(),
    promises: [
      RESTING_PROMISE,
      facingPromise("billMouth", "z", 0),
      facingPromise("cardMouth", "z", 0),
      facingPromise("upperBillMouth", "z", 0),
      facingPromise("upperCardMouth", "z", 0),
      facingPromise("spine", "x", 180),
      facingPromise("rightFlap", "x", 0),
      // The 110 mm span ends at the straight edges. The closed back bows another 3.6 mm.
      partReaches("spineHide", "x", "min", -0.0586),
      ...placedAt("spine", { x: -0.0586, y: 0.009 }),
      partReaches("spineHide", "x", "max", -0.055 + LEATHER),
      partReaches("lowerLeaf", "x", "max", W.width / 2),
      partReaches("upperLeaf", "y", "max", W.thickness),
      ...openedTo(0),
      ...holds(0.00076, 0.001),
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
    create: () => wallet(),
    // Spine and leaf turn by half of the opening each.
    state: { foldHinge: 45 },
    promises: openedTo(90),
  },
  "wallet-open-past-its-fold": {
    create: () => wallet(),
    state: { foldHinge: 89 },
    faults: "Coordinate outside travel on foldHinge",
  },
  "wallet-of-an-own-size": {
    create: () => wallet(OWN),
    promises: [
      RESTING_PROMISE,
      partReaches("upperLeaf", "y", "max", OWN.thickness),
      partReaches("lowerLeaf", "y", "max", OWN.leather),
      partReaches("cardPocket", "x", "max", OWN.leather / 2 + OWN.pocketWidth / 2),
      partReaches("cardPocket", "z", "max", OWN.pocketHeight / 2 - OWN.pocketDrop),
      ...holds(OWN.cardGap - 1e-9, OWN.thickness / 2 - 3 * OWN.leather - OWN.cardGap - 1e-9),
    ],
  },
  "wallet-of-an-own-size-opened-flat": {
    create: () => wallet(OWN),
    state: travelEndState("foldHinge"),
    promises: (["upperLeaf", "spineHide", "lowerLeaf"] as const).flatMap((part) => [
      partReaches(part, "y", "min", 0),
      partReaches(part, "y", "max", OWN.leather),
    ]),
  },
  ...faultyCases<Changes>(wallet, {
    "wallet-narrower-than-a-card": [{ width: 0.1 }, "A bank card lies across the card pocket."],
    "wallet-pocket-too-tight": [{ thickness: 0.012 }, "A bank card slides into the card pocket."],
    "wallet-of-too-thick-a-leather": [
      { leather: 0.0028 },
      "A banknote lies between the hide and the liner.",
    ],
    "wallet-pocket-wider-than-its-leaf": [
      { pocketWidth: 0.12 },
      "The card pocket lies on the liner.",
    ],
    "wallet-pocket-over-the-leaf's-end": [
      { pocketDrop: 0.03 },
      "The card pocket ends on the liner.",
    ],
    "wallet-round": [{ corner: 0.05 }, "The leaf keeps a straight edge between its corners."],

    "wallet-folding-over-backwards": [
      { foldTravel: 200 },
      "The wallet opens flat and no further.",
    ],
  }),
};

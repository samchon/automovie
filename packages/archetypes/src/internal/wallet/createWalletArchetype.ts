import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { pocketOutline } from "../device-parts/pocketOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import { geared } from "../rig-ties/geared";
import { WALLET_COLORS } from "./WALLET_COLORS";
import { WALLET_LAWS } from "./WALLET_LAWS";
import { WALLET_UNITS } from "./WALLET_UNITS";

type Dimension = AutoMovieArchetypeWallet.Dimension;
type Affordance = AutoMovieArchetypeWallet.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Where the spine's bow is stated, in shares of half its height: a parabola. */
const SPINE = [-0.5, 0, 0.5] as const;

/** Nominal length and thickness of an ISO/IEC 7810 ID-1 bank card, metres. */
const CARD = { length: 0.0856, thickness: 0.00076 } as const;

/** Lays a plate drawn upright level, its outline's `+Y` toward `+Z`. */
const LEVEL = { x: 90 } as const;

/** The layers of each leaf, from its hide inward. */
const LOWER = [
  "lowerLeaf",
  "billHem",
  "liner",
  "cardHem",
  "cardPocket",
] as const;
const UPPER = [
  "upperLeaf",
  "upperHem",
  "upperLiner",
  "upperCardHem",
  "upperCardPocket",
] as const;

/** The fold's axis along the spine, positive as the upper leaf opens. */
const FOLD = {
  axes: "model",
  facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
} as const;

/** Out of a compartment's mouth. */
const MOUTH = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 1, y: 0, z: 0 },
} as const;

/**
 * A bi-fold wallet lying shut on its lower leaf, its spine on `-X`. Each leaf is an
 * outer hide and a liner with a bill compartment between them, and a card pocket
 * on the liner. All open toward `+Z`.
 *
 * The spine is as high as the space between the hides. It turns about its lower
 * inner edge and the upper leaf about its upper inner edge, each by half of the
 * opening, so that both hides and the spine end in one plane at 180 degrees.
 *
 * The spine's leather bows out by `spineBulge` while the wallet is shut and draws flat as
 * it opens. The hides and the liners are stiff plates.
 */
export function createWalletArchetype(
  { location, id, colors, ...stated }: AutoMovieArchetypeWallet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const painted = { ...WALLET_COLORS, ...colors };
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const leather = quantity<Dimension>("leather");
  const cardGap = quantity<Dimension>("cardGap");
  const seam = quantity<Dimension>("seam");
  const pocketWidth = quantity<Dimension>("pocketWidth");
  const pocketHeight = quantity<Dimension>("pocketHeight");
  const leafWidth = difference<Dimension>(quantity("width"), leather);
  // The two closed leaves share the thickness.
  const leaf = scaled<Dimension>(0.5, thickness);
  const edge = difference<Dimension>(
    difference<Dimension>(leaf, leather),
    cardGap,
  );
  const billGap = difference<Dimension>(edge, scaled<Dimension>(2, leather));
  /** From the middle of the hide to the middle of the leaf's edge. */
  const inward = scaled<Dimension>(0.5, difference<Dimension>(edge, leather));

  const outline = roundedOutline<Dimension>(
    leafWidth,
    height,
    quantity("corner"),
  );
  const pocket = roundedOutline<Dimension>(pocketWidth, pocketHeight, seam);
  const layers = (
    [hide, hem, liner, cardHem, card]: typeof LOWER | typeof UPPER,
  ): Node<IAutoMovieModelElement>[] => [
    extrudedPart(hide, outline, leather, painted.hide),
    extrudedPart(
      hem,
      pocketOutline<Dimension>(leafWidth, height, seam),
      billGap,
      painted.hem,
    ),
    extrudedPart(liner, outline, leather, painted.liner),
    extrudedPart(
      cardHem,
      pocketOutline<Dimension>(pocketWidth, pocketHeight, seam),
      cardGap,
      painted.hem,
    ),
    extrudedPart(card, pocket, leather, painted.pocket),
  ];
  /** Each layer on the one before it; `in` is the side of a plate that faces in. */
  const stacked = (
    names: typeof LOWER | typeof UPPER,
    inner: "min" | "max",
  ): Node<IAutoMovieModelConnection>[] =>
    names.slice(1).map((child, index): Node<IAutoMovieModelConnection> => ({
      parent: {
        part: names[index]!,
        align: { z: inner },
        // The card pocket lies below the middle of the liner.
        ...(index === 2 ? { offset: { y: scaled<Dimension>(-1, quantity("pocketDrop")) } } : {}),
      },
      child: { part: child, align: { z: inner === "min" ? "max" : "min" } },
    }));
  const halfSpine = difference<Dimension>(leaf, leather);
  const bevel = quantity<Dimension>("bevel");
  const spineBulge = quantity<Dimension>("spineBulge");
  /** The spine with its middle this far out of the plane of its edges. */
  const spine = (out: Value | null) => {
    const x = scaled<Dimension>(0.5, leather);
    const z = scaled<Dimension>(0.5, height);
    const inner = difference<Dimension>(halfSpine, bevel);
    const cut = (y: Value, short: boolean, bow: Value) =>
      chamferedSection<Dimension>(
        "xz",
        y,
        short ? difference(x, bevel) : x,
        short ? difference(z, bevel) : z,
        bevel,
        out === null || bow === 0
          ? undefined
          : { x: scaled(scaled<Dimension>(-1, bow), out), other: 0 },
      );
    return {
      type: "loft",
      outer: [
        cut(scaled(-1, halfSpine), true, 0),
        cut(scaled(-1, inner), false, 0),
        ...SPINE.map((at) => cut(scaled(at, inner), false, difference<never>(1, scaled<never>(at, at)))),
        cut(inner, false, 0),
        cut(halfSpine, true, 0),
      ],
    } as const;
  };
  return {
    type: "model",
    location,
    id: id ?? "wallet",
    name: "bi-fold wallet",
    draw: authoredDraw<Dimension>(
      "wallet",
      WALLET_UNITS,
      stated,
      seed,
      [
        {
          terms: { pocketWidth: 1, seam: -2 },
          minimum: CARD.length,
          reason: "A bank card lies across the card pocket.",
        },
        {
          terms: { cardGap: 1 },
          minimum: CARD.thickness,
          reason: "A bank card slides into the card pocket.",
        },
        {
          // A leaf less its hide, its liner, its card pocket and the pocket's room.
          terms: { thickness: 0.5, leather: -3, cardGap: -1 },
          minimum: 0,
          reason: "A banknote lies between the hide and the liner.",
        },
        {
          terms: { width: 1, leather: -1, pocketWidth: -1 },
          minimum: 0,
          reason: "The card pocket lies on the liner.",
        },
        {
          terms: { height: 0.5, pocketHeight: -0.5, pocketDrop: -1 },
          minimum: 0,
          reason: "The card pocket ends on the liner.",
        },
        {
          terms: { height: 1, corner: -2 },
          minimum: 0,
          reason: "The leaf keeps a straight edge between its corners.",
        },
        {
          terms: { foldTravel: 1 },
          maximum: 180,
          reason: "The wallet opens flat and no further.",
        },
      ],
      undefined,
      WALLET_LAWS,
    ),
    stands: true,
    parts: [
      ...layers(LOWER),
      ...layers(UPPER),
      { id: "spineHide", shape: spine(null), color: painted.spine },
    ],
    formings: [
      {
        id: "spineDrawn",
        part: "spineHide",
        by: { of: "foldHinge" },
        rows: [
          {
            at: 0,
            shape: spine(spineBulge),
            sites: [
              {
                site: "spine",
                at: {
                  part: null,
                  offset: {
                    x: scaled(-1, sum(scaled<Dimension>(0.5, quantity("width")), spineBulge)),
                    y: leaf,
                  },
                },
              },
            ],
          },
          { at: scaled<Dimension>(0.5, quantity("foldTravel")) },
        ],
      },
    ],
    connections: [
      placeAt<Dimension>("lowerLeaf", { x: scaled<Dimension>(0.5, leather) }, { z: "max" }, LEVEL),
      ...stacked(LOWER, "min"),
      {
        // The leaf lies level by a turn about X, which this one takes back.
        parent: { part: "lowerLeaf", align: { x: "min", z: "min" }, turn: { x: -90 } },
        child: { part: "spineHide", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "spineHide", align: { x: "max", y: "max" }, turn: { x: 90 } },
        child: { part: "upperLeaf", align: { x: "min", z: "max" } },
      },
      ...stacked(UPPER, "max"),
    ],
    relations: [
      { type: "apart", things: UPPER, from: [...LOWER, "spineHide"] },
      { type: "apart", things: ["spineHide"], from: LOWER },
    ],
    joints: [
      {
        id: "foldHinge",
        kind: "hinge",
        at: { part: "spineHide", align: { x: "max", y: "max" }, ...FOLD },
        travel: scaled<Dimension>(0.5, quantity("foldTravel")),
        carries: UPPER,
        rides: "spineTurn",
      },
      {
        id: "spineTurn",
        kind: "hinge",
        at: { part: "lowerLeaf", align: { x: "min", z: "min" }, ...FOLD },
        carries: ["spineHide"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "spine",
        symmetry: "none",
        at: {
          part: "spineHide",
          align: { x: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: thickness,
        length: height,
      },
      ...(
        [
          ["leftFlap", "lowerLeaf", -1],
          ["rightFlap", "upperLeaf", 1],
        ] as const
      ).map(([site, part, down]) => ({
        id: site,
        symmetry: "none" as const,
        at: {
          part,
          align: { x: "max" as const },
          offset: { z: scaled<Dimension>(down, inward) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: edge,
        length: height,
      })),
      ...(
        [
          ["billMouth", "billHem"],
          ["cardMouth", "cardHem"],
          ["upperBillMouth", "upperHem"],
          ["upperCardMouth", "upperCardHem"],
        ] as const
      ).map(([site, part]) => ({
        id: site,
        at: { part, align: { y: "max" as const }, facing: MOUTH },
      })),
    ]),
    rig: { couplings: [geared<Dimension>("spineTurn", "foldHinge")] },
    physics: { mass: quantity<Dimension>("mass"), material: "leather" },
  };
}

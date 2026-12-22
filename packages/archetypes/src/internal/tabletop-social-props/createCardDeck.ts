import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { TABLETOP_SOCIAL_PROPS_BANDS } from "./TABLETOP_SOCIAL_PROPS_BANDS";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/** A card's cut corners and its back's white margin, as shares of its width. */
const CORNER: number = 0.05;
const MARGIN: number = 0.05;

/**
 * A deck lying flat, card on card, its long edges along `+Z` and its backs up.
 *
 * `cut` slides the upper half off the lower one. `fanPivot` turns the top card
 * about a place near one corner and every card below it by its share, so the
 * deck opens into an even fan.
 */
export function createCardDeck(
  params: AutoMovieArchetypeTabletopSocialProps.ICardDeckParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, cards, ...fixed } = params;
  const cardWidth = { dimension: "cardWidth" } as const;
  const cardLength = { dimension: "cardLength" } as const;
  const card = { dimension: "cardThickness" } as const;
  const cut = { dimension: "cut" } as const;
  const fanInset = { dimension: "fanInset" } as const;
  const fanAngle = { dimension: "fanAngle" } as const;
  const mass = { dimension: "mass" } as const;
  const lower: number = Math.floor(cards / 2);
  const order: readonly number[] = Array.from({ length: cards }, (_, i) => i);

  /** The card's outline, inset from every edge by a share of its width. */
  const outline = (inset: number): readonly Corner[] => {
    const halfWidth = scaled(0.5 - inset, cardWidth);
    const halfLength = difference(
      scaled(0.5, cardLength),
      scaled(inset, cardWidth),
    );
    const across = scaled(0.5 - inset - CORNER, cardWidth);
    const along = difference(halfLength, scaled(CORNER, cardWidth));
    return [
      { x: scaled(-1, across), y: scaled(-1, halfLength) },
      { x: across, y: scaled(-1, halfLength) },
      { x: halfWidth, y: scaled(-1, along) },
      { x: halfWidth, y: along },
      { x: across, y: halfLength },
      { x: scaled(-1, across), y: halfLength },
      { x: scaled(-1, halfWidth), y: along },
      { x: scaled(-1, halfWidth), y: scaled(-1, along) },
    ];
  };
  const parts: readonly Node<IAutoMovieModelElement>[] = order.flatMap(
    (i): Node<IAutoMovieModelElement>[] => [
      {
        id: `card${i}`,
        shape: { type: "extrusion", outer: outline(0), depth: card },
        color: "#f3efe4",
      },
      {
        id: `back${i}`,
        shape: { type: "sheet", outline: outline(MARGIN) },
        color: "#7a1f2b",
      },
    ],
  );
  const connections: readonly Node<IAutoMovieModelConnection>[] = order.flatMap(
    (i): Node<IAutoMovieModelConnection>[] => [
      {
        parent: {
          part: null,
          offset: { y: scaled(i, card) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        // Laid flat, its own +Z points down.
        child: { part: `card${i}`, align: { z: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { y: scaled(i + 1, card) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: -1, y: 0, z: 0 } },
        },
        child: { part: `back${i}` },
      },
    ],
  );
  const fan = order.slice(1).map(
    (i): Node<IAutoMovieModelJoint<Affordance>> => ({
      id: i === cards - 1 ? "fanPivot" : `card${i}`,
      kind: "hinge",
      at: {
        part: null,
        offset: {
          x: difference(scaled(0.5, cardWidth), fanInset),
          y: scaled(i, card),
          z: difference(fanInset, scaled(0.5, cardLength)),
        },
      },
      ...(i === cards - 1
        ? { travel: fanAngle }
        : {
            follows: { type: "ratio", id: "fanPivot", ratio: i / (cards - 1) },
          }),
      carries: [`card${i}`, `back${i}`],
      rides: i < lower ? null : "cut",
    }),
  );
  const packet = (
    name: "leftHalf" | "rightHalf",
    from: number,
    count: number,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: name,
    kind: "handle",
    symmetry: "half",
    at: {
      part: `card${from}`,
      offset: { y: scaled(0.5 * (count - 1), card) },
      axes: "model",
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    grip: "precision",
    aperture: cardWidth,
    length: cardLength,
  });

  return {
    type: "model",
    location,
    id: id ?? "cardDeck",
    name: "deck of cards",
    draw: {
      family: "tabletopSocialProps",
      units: TABLETOP_SOCIAL_PROPS_UNITS,
      seed,
      fixed,
      bands: TABLETOP_SOCIAL_PROPS_BANDS.cardDeck,
      choices: {
        kind: { value: "cardDeck", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { cardWidth: 0.5, fanInset: -1 },
          minimum: 0,
          reason: "The fan's pivot lies on the card.",
        },
        {
          terms: { cardLength: 1, cardWidth: -1 },
          minimum: 0,
          reason: "A card is longer than it is wide.",
        },
      ],
    },
    parts,
    connections,
    joints: [
      {
        id: "cut",
        kind: "slider",
        at: {
          part: null,
          offset: { y: scaled(lower, card) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        travel: cut,
        // Each upper card rides it through its own turn of the fan.
        carries: [],
      },
      ...fan,
    ],
    sites: [
      packet("leftHalf", 0, lower),
      packet("rightHalf", lower, cards - lower),
      {
        id: "topCard",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: `card${cards - 1}`,
          offset: { y: scaled(0.5, card) },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: cardWidth,
        depth: cardLength,
      },
    ],
    stands: true,
    physics: { mass, material: "paper" },
  };
}

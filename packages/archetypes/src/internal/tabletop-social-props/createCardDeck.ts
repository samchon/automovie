import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "./TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";
import { declareStackedCards } from "./declareStackedCards";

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
  const { corner, margin } = TABLETOP_SOCIAL_PROPS_REFERENCE.cardDeck;
  const cardWidth = { dimension: "cardWidth" } as const;
  const cardLength = { dimension: "cardLength" } as const;
  const card = { dimension: "cardThickness" } as const;
  const cut = { dimension: "cut" } as const;
  const fanInset = { dimension: "fanInset" } as const;
  const fanAngle = { dimension: "fanAngle" } as const;
  const mass = { dimension: "mass" } as const;
  const lower: number = Math.floor(cards / 2);
  const order: readonly number[] = Array.from({ length: cards }, (_, i) => i);
  const { parts, connections } = declareStackedCards(cards, params.colors);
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
      ...(i === cards - 1 ? { travel: fanAngle } : {}),
      carries: [`card${i}`, `back${i}`],
      rides: i < lower ? null : "cut",
    }),
  );
  const packet = (
    name: "leftHalf" | "rightHalf",
    from: number,
    count: number,
    rides: "cut" | null,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: name,
    symmetry: "half",
    at: {
      part: `card${from}`,
      offset: { y: scaled(0.5 * (count - 1), card) },
      axes: "model",
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    // A packet moves as one; the fan turns its cards singly.
    rides,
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
      fixed: { corner, margin, ...fixed },
      choices: {
        kind: { value: "cardDeck", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { cardWidth: 1, fanInset: -1 },
          minimum: 0,
          reason: "The fan's pivot lies on the card.",
        },
        {
          terms: { cardLength: 1, fanInset: -1 },
          minimum: 0,
          reason: "The fan's pivot lies on the card.",
        },
        {
          terms: { cardLength: 0.5, margin: -1, corner: -1 },
          minimum: 0,
          reason: "The printed back lies inside the card's margin.",
        },
        {
          terms: { cardWidth: 0.5, margin: -1, corner: -1 },
          minimum: 0,
          reason: "The printed back lies inside the card's margin.",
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
    rig: {
      couplings: order.slice(1, -1).map((i) => geared<Dimension>(`card${i}`, "fanPivot", i / (cards - 1))),
    },
    sites: touching([
      packet("leftHalf", 0, lower, null),
      packet("rightHalf", lower, cards - lower, "cut"),
      {
        id: "topCard",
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
    ]),
    stands: true,
    physics: { mass, material: "paper" },
  };
}
type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

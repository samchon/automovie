import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "./TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";
import { declareCard } from "./declareCard";
import { fannedCards } from "./fannedCards";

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
  const lower = { dimension: "{stack.half}" } as const;
  const top = difference<never>(cards, 1);
  const count = {
    name: "cards", value: cards, least: 2, most: MOST_COPIES,
    reason: "A stack needs at least two cards.",
  };
  const pivot = {
    x: difference(scaled(0.5, cardWidth), fanInset),
    z: difference(fanInset, scaled(0.5, cardLength)),
  };
  // The lower half lies still while the upper one rides the cut, under the top card.
  const packetCards = (
    id: string,
    back: string,
    first: IAutoMovieModelDeclaration.IExpression<Scoped>,
    copies: IAutoMovieModelDeclaration.IExpression<Scoped>,
    rides: "cut" | null,
  ) => ({
    ...declareCard(id, back, params.colors),
    repeats: [fannedCards({
      card: id,
      back,
      first,
      count: copies,
      rides,
      pivot,
      leader: "fanPivot",
      share: { type: "/", left: { type: "+", left: "copy", right: first }, right: top },
    })],
  });
  const bottom = packetCards("card", "back", 0, lower, null);
  const leader = declareCard("topCard", "topBack", params.colors, scaled(top, card));
  const packet = (
    name: "leftHalf" | "rightHalf",
    from: string,
    middle: IAutoMovieModelDeclaration.IExpression<Scoped>,
    rides: "cut" | null,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: name,
    symmetry: "half",
    at: {
      part: from,
      offset: { y: scaled<Scoped>(middle, card) },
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
      fixed: { corner, margin, cards, ...fixed },
      limits: { cards: countLimit<Dimension>(count.least, count.reason, count.most) },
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
    parts: [],
    groups: [{
      index: "stack",
      count,
      atFirst: {
        physics: { mass, material: "paper" },
        parts: [...bottom.parts, ...leader.parts],
        connections: [...bottom.connections, ...leader.connections],
        repeats: bottom.repeats,
        groups: [{
          index: "interior",
          count,
          extra: -2,
          atFirst: packetCards("upperCard", "upperBack", lower, difference<Scoped>(top, lower), "cut"),
        }],
        joints: [
          {
            id: "cut",
            kind: "slider",
            at: {
              part: null,
              offset: { y: scaled<Scoped>(lower, card) },
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
            },
            travel: cut,
            // Each upper card rides it through its own turn of the fan.
            carries: [],
          },
          {
            id: "fanPivot",
            kind: "hinge",
            at: { part: null, offset: { ...pivot, y: scaled(top, card) } },
            travel: fanAngle,
            carries: ["topCard", "topBack"],
            rides: "cut",
          },
        ],
        sites: touching([
          packet("leftHalf", "card0", scaled<Scoped>(0.5, difference<Scoped>(lower, 1)), null),
          packet("rightHalf", "topCard", scaled<Scoped>(-0.5, difference<Scoped>(top, lower)), "cut"),
          {
            id: "topCard",
            symmetry: "none",
            at: {
              part: "topCard",
              offset: { y: scaled(0.5, card) },
              axes: "model",
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
            },
            width: cardWidth,
            depth: cardLength,
          },
        ]),
      },
    }],
    stands: true,
    physics: null,
  };
}
type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;

type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Scoped>;

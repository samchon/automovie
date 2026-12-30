import type { IAutoMovieModelDeclaration } from "@automovie/interface";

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
 * A player's few cards, closed in one stack with their backs up.
 *
 * `fan` turns the top card about a place near the middle of the short edge at
 * `-Z`. Every other card follows by its share, from as far the other way for the
 * lowest, so the hand opens evenly to both sides.
 */
export function createCardHand(
  params: AutoMovieArchetypeTabletopSocialProps.ICardHandParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, cards, ...fixed } = params;
  const { corner, margin } = TABLETOP_SOCIAL_PROPS_REFERENCE.cardHand;
  const cardWidth = { dimension: "cardWidth" } as const;
  const card = { dimension: "cardThickness" } as const;
  const fanInset = { dimension: "fanInset" } as const;
  const last = difference<never>(cards, 1);
  const count = {
    name: "cards", value: cards, least: 2, most: MOST_COPIES,
    reason: "A stack needs at least two cards.",
  };
  /** A short edge between the card's cut corners. */
  const edge = difference<Dimension>(
    cardWidth,
    scaled(2, { dimension: "corner" }),
  );
  const held = difference<Dimension>(
    fanInset,
    scaled(0.5, { dimension: "cardLength" }),
  );
  const below = declareCard("card", "back", params.colors);
  const top = declareCard(
    "topCard",
    "topBack",
    params.colors,
    scaled(last, card),
  );
  return {
    type: "model",
    location,
    id: id ?? "cardHand",
    name: "hand of cards",
    draw: {
      family: "tabletopSocialProps",
      units: TABLETOP_SOCIAL_PROPS_UNITS,
      seed,
      fixed: { corner, margin, cards, ...fixed },
      limits: { cards: countLimit<Dimension>(count.least, count.reason, count.most) },
      choices: {
        kind: { value: "cardHand", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { cardLength: 1, fanInset: -1 },
          minimum: 0,
          reason: "The fingers hold the hand on its cards.",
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
        physics: { mass: { dimension: "mass" }, material: "paper" },
        parts: [...below.parts, ...top.parts],
        connections: [...below.connections, ...top.connections],
        repeats: [
          fannedCards({
            card: "card",
            back: "back",
            first: 0,
            count: last,
            pivot: { z: held },
            rides: null,
            leader: "fan",
            share: {
              type: "-",
              left: {
                type: "/",
                left: { type: "*", left: 2, right: "copy" },
                right: last,
              },
              right: 1,
            },
          }),
        ],
        joints: [
          {
            id: "fan",
            kind: "hinge",
            at: { part: null, offset: { y: scaled(last, card), z: held } },
            travel: scaled<Dimension>(0.5, { dimension: "fanAngle" }),
            carries: ["topCard", "topBack"],
            rides: null,
          },
        ],
        sites: touching([
          {
            id: "pinch",
            symmetry: "half",
            at: {
              part: null,
              offset: { y: scaled(scaled<never>(0.5, cards), card), z: held },
              facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
            },
            aperture: scaled(cards, card),
            length: edge,
          },
          {
            id: "mouth",
            symmetry: "half",
            at: {
              part: "topCard",
              align: { y: "max" },
              axes: "model",
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
            },
            aperture: card,
            length: edge,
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

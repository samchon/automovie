import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { TABLETOP_SOCIAL_PROPS_BANDS } from "./TABLETOP_SOCIAL_PROPS_BANDS";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_REFERENCE } from "./TABLETOP_SOCIAL_PROPS_REFERENCE";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";
import { declareStackedCards } from "./declareStackedCards";

type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;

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
  const last: number = cards - 1;
  const held = difference<Dimension>(
    fanInset,
    scaled(0.5, { dimension: "cardLength" }),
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
      fixed: { corner, margin, ...fixed },
      bands: TABLETOP_SOCIAL_PROPS_BANDS.cardHand,
      choices: {
        kind: { value: "cardHand", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { cardLength: 0.5, fanInset: -1 },
          minimum: 0,
          reason: "The fingers hold the hand near one short edge.",
        },
        {
          terms: { cardLength: 1, cardWidth: -1 },
          minimum: 0,
          reason: "A card is longer than it is wide.",
        },
        {
          terms: { cardWidth: 0.5, margin: -1, corner: -1 },
          minimum: 0,
          reason: "The printed back lies inside the card's margin.",
        },
      ],
    },
    ...declareStackedCards(cards),
    joints: Array.from({ length: cards }, (_, i) => i)
      // The middle card of an odd hand keeps its place.
      .filter((i) => 2 * i !== last)
      .map(
        (
          i,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelJoint<Affordance>,
          Dimension
        > => ({
          id: i === last ? "fan" : `card${i}`,
          kind: "hinge",
          at: { part: null, offset: { y: scaled(i, card), z: held } },
          ...(i === last
            ? { travel: scaled<Dimension>(0.5, { dimension: "fanAngle" }) }
            : {
                follows: {
                  type: "ratio",
                  id: "fan",
                  ratio: (2 * i) / last - 1,
                },
              }),
          carries: [`card${i}`, `back${i}`],
          rides: null,
        }),
      ),
    sites: touching([
      {
        id: "pinch",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: scaled(0.5 * cards, card), z: held },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(cards, card),
        length: scaled(0.5, cardWidth),
      },
      {
        id: "slot",
        kind: "handle",
        symmetry: "half",
        at: {
          part: `card${last}`,
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: card,
        length: scaled(0.5, cardWidth),
      },
    ]),
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "paper" },
  };
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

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
 * One card of a deck of single cards, lying flat with its back up and its long
 * edges along `+Z`. Every place other cards and hands need of it is a site, so a
 * packet of such cards can be stacked, held, fanned and parted card by card.
 */
export function createSingleCard(
  params: AutoMovieArchetypeTabletopSocialProps.ISingleCardParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const { corner, margin } = TABLETOP_SOCIAL_PROPS_REFERENCE.singleCard;
  const cardWidth = { dimension: "cardWidth" } as const;
  const cardLength = { dimension: "cardLength" } as const;
  const card = { dimension: "cardThickness" } as const;
  const fanInset = { dimension: "fanInset" } as const;
  const pivot = {
    x: difference<Dimension>(scaled(0.5, cardWidth), fanInset),
    z: difference<Dimension>(fanInset, scaled(0.5, cardLength)),
  };
  return {
    type: "model",
    location,
    id: id ?? "singleCard",
    name: "playing card",
    draw: {
      family: "tabletopSocialProps",
      units: TABLETOP_SOCIAL_PROPS_UNITS,
      seed,
      fixed: { corner, margin, ...fixed },
      bands: TABLETOP_SOCIAL_PROPS_BANDS.singleCard,
      choices: {
        kind: { value: "singleCard", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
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
        {
          terms: { cardWidth: 0.5, margin: -1, corner: -1 },
          minimum: 0,
          reason: "The printed back lies inside the card's margin.",
        },
      ],
    },
    ...declareStackedCards(1),
    sites: touching([
      { id: "base", kind: "socket", at: { part: null } },
      { id: "top", kind: "socket", at: { part: null, offset: { y: card } } },
      { id: "pivot", kind: "socket", at: { part: null, offset: pivot } },
      {
        id: "pivotTop",
        kind: "socket",
        at: { part: null, offset: { ...pivot, y: card } },
      },
      {
        id: "sides",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "card0",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: cardWidth,
        length: cardLength,
      },
      {
        id: "ends",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "card0",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: cardLength,
        length: cardWidth,
      },
      {
        id: "slot",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "card0",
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

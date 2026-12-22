import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { mul, sub } from "../hobby-geometry/hobbyGeometry";
import { TABLETOP_SOCIAL_PROPS_BANDS } from "./TABLETOP_SOCIAL_PROPS_BANDS";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;

/**
 * A deck lying flat in two halves, its long edges along `+Z`, with the top
 * card's back on top.
 */
export function createCardDeck(
  params: AutoMovieArchetypeTabletopSocialProps.ICardDeckParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const cardWidth = { dimension: "cardWidth" } as const;
  const cardLength = { dimension: "cardLength" } as const;
  const deck = { dimension: "deckThickness" } as const;
  const card = { dimension: "cardThickness" } as const;
  const cut = { dimension: "cut" } as const;
  const fanInset = { dimension: "fanInset" } as const;
  const mass = { dimension: "mass" } as const;
  const halfWidth = mul(0.5, cardWidth);
  const halfLength = mul(0.5, cardLength);
  const corner = mul(0.05, cardWidth);
  const across = sub(halfWidth, corner);
  const along = sub(halfLength, corner);
  const half = mul(0.5, deck);
  const rightTop = sub(deck, card);

  /** A card's outline with its corners cut, at one height. */
  const outline = (y: Value): readonly Point[] => [
    { x: mul(-1, halfWidth), y, z: mul(-1, along) },
    { x: mul(-1, across), y, z: mul(-1, halfLength) },
    { x: across, y, z: mul(-1, halfLength) },
    { x: halfWidth, y, z: mul(-1, along) },
    { x: halfWidth, y, z: along },
    { x: across, y, z: halfLength },
    { x: mul(-1, across), y, z: halfLength },
    { x: mul(-1, halfWidth), y, z: along },
  ];
  const packet = (
    name: "leftHalf" | "rightHalf",
  ): IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<Affordance>,
    Dimension
  > => ({
    id: name,
    kind: "handle",
    symmetry: "half",
    at: {
      part: name,
      align: { y: "center" },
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
          terms: { deckThickness: 0.5, cardThickness: -1 },
          minimum: 0,
          reason: "The upper half holds more than its top card.",
        },
        {
          terms: { cardWidth: 0.5, fanInset: -1 },
          minimum: 0,
          reason: "The fan's pivot lies on the card.",
        },
        {
          terms: { cardLength: 1, cardWidth: -0.1 },
          minimum: 0,
          reason: "The card is long enough for its cut corners.",
        },
      ],
    },
    parts: [
      {
        id: "leftHalf",
        shape: { type: "loft", outer: [outline(0), outline(half)] },
        color: "#f3efe4",
      },
      {
        id: "rightHalf",
        shape: { type: "loft", outer: [outline(half), outline(rightTop)] },
        color: "#ebe6d8",
      },
      {
        id: "topCard",
        shape: { type: "loft", outer: [outline(rightTop), outline(deck)] },
        color: "#7a1f2b",
      },
    ],
    joints: [
      {
        id: "cut",
        kind: "slider",
        at: {
          part: null,
          offset: { y: half },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        travel: cut,
        carries: ["rightHalf", "topCard"],
      },
    ],
    sites: [
      packet("leftHalf"),
      packet("rightHalf"),
      {
        id: "topCard",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: { part: "topCard", align: { y: "max" } },
        width: cardWidth,
        depth: cardLength,
      },
      {
        id: "fanPivot",
        kind: "socket",
        at: {
          part: "topCard",
          align: { x: "max", y: "max", z: "min" },
          offset: { x: mul(-1, fanInset), z: fanInset },
        },
      },
    ],
    stands: true,
    physics: { mass, material: "paper" },
  };
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { paintedMark } from "../device-parts/paintedMark";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { sheetOf } from "../yielding-parts/sheetOf";
import { PLAYING_CARD } from "./PLAYING_CARD";
import { PLAYING_CARD_COLORS } from "./PLAYING_CARD_COLORS";
import { PLAYING_CARD_SUITS } from "./PLAYING_CARD_SUITS";
import { declareTabletopSites } from "./declareTabletopSites";

/**
 * One face-down paper card lying flat with its long edge along `Z`: its printed
 * back up, an ace on its underside.
 */
export function createPlayingCardArchetype(
  params: AutoMovieArchetypePlayingCard.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlayingCard.Affordance,
  Dimension
> {
  const { location, id, suit = "hearts", sheet, colors: own, ...sizes } = params;
  const fixed = { ...PLAYING_CARD, ...sizes };
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const margin = scaled<Dimension>(2, quantity("border"));
  const pip = quantity<Dimension>("pip");
  const sign = PLAYING_CARD_SUITS[suit];
  const colors = { ...PLAYING_CARD_COLORS, suit: sign.color, ...own };
  // Back and suit are flat marks on the card. A card that is bent as a sheet
  // leaves them flat.
  const marks = [
    paintedMark<Dimension>(
      "back",
      "card",
      "top",
      rectangleOutline(difference(width, margin), difference(length, margin)),
      colors.back,
    ),
    paintedMark<Dimension>(
      "suit",
      "card",
      "underside",
      sign.outline.map(([across, up]) => ({
        x: scaled(across, pip),
        y: scaled(up, pip),
      })),
      colors.suit,
    ),
  ];
  const draw = authoredDraw<Dimension>(
    "playingCard",
    {
      width: "m",
      length: "m",
      thickness: "m",
      border: "m",
      pip: "m",
      mass: "kg",
    },
    fixed,
    undefined,
    undefined,
    undefined,
    {
      border: scaled(0.05, width),
      pip: scaled(0.35, width),
    },
  );
  return {
    type: "model",
    location,
    id: id ?? "playingCard",
    name: "playing card",
    draw: {
      ...draw,
      choices: {
        suit: {
          value: suit,
          options: { hearts: {}, diamonds: {}, clubs: {}, spades: {} },
        },
      },
    },
    parts: [
      {
        id: "card",
        shape: { type: "box", width, height: thickness, depth: length },
        color: colors.card,
        ...sheetOf(sheet, "z", ["grip"]),
      },
      ...marks.map((mark) => mark.part),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "card", align: { y: "min" } },
      },
      ...marks.map((mark) => mark.connection),
    ],
    sites: touching(declareTabletopSites<Dimension>("card", thickness)),
    physics: { mass: quantity("mass"), material: "paper" },
  };
}

type Dimension = AutoMovieArchetypePlayingCard.Dimension;

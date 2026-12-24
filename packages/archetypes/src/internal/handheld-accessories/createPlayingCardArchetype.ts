import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { paintedMark } from "../device-parts/paintedMark";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { sheetOf } from "../yielding-parts/sheetOf";
import { PLAYING_CARD } from "./PLAYING_CARD";
import { PLAYING_CARD_SUITS } from "./PLAYING_CARD_SUITS";
import { declareTabletopSites } from "./declareTabletopSites";

type Dimension = AutoMovieArchetypePlayingCard.Dimension;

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
  const { location, id, suit = "hearts", sheet, ...sizes } = params;
  const fixed = { ...PLAYING_CARD, ...sizes };
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const margin = scaled<Dimension>(2, quantity("border"));
  const pip = quantity<Dimension>("pip");
  const sign = PLAYING_CARD_SUITS[suit];
  // @todo Waits for the engine to bend a marking with the limp part it is painted
  //   on. Then back and suit follow the card's sheet; until then they stay flat.
  const marks = [
    paintedMark<Dimension>(
      "back",
      "card",
      "top",
      rectangleOutline(difference(width, margin), difference(length, margin)),
      "#b22a2a",
    ),
    paintedMark<Dimension>(
      "suit",
      "card",
      "underside",
      sign.outline.map(([across, up]) => ({
        x: scaled(across, pip),
        y: scaled(up, pip),
      })),
      sign.color,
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
    openLaws<Dimension>(fixed, {
      border: scaled(0.05, width),
      pip: scaled(0.35, width),
    }),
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
        color: "#f7f5ef",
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

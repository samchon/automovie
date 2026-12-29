import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { builtCount } from "../authored-measures/builtCount";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { fannedCards } from "./fannedCards";

type Measure = IObjectPart.Measure;

/** A deck in one stack with its backs up, whose upper half slides off and whose cards fan. */
export function declareCardDeckPart(
  params: AutoMovieArchetypeTabletopSocialProps.ICardDeckPartParams,
  reference: (typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE)["cardDeck"],
): IAutoMoviePartAssembly {
  const { cards: whole, cut, fanInset, fanAngle, margin, ...weighed } = reference;
  const { size, kg } = ownSizes(weighed, params, [params.cards]);
  const { cardWidth, cardLength, cardThickness } = size;
  const stated: number = params.cards ?? whole;
  const cards: number = builtCount(stated, 2);
  if (cards === 0)
    return declareObjectPart({
      pieces: {},
      counts: { cards: { count: stated, least: 2, reason: "A cut makes two packets." } },
    });
  const lower: number = Math.floor(cards / 2);
  const top: number = cards - 1;
  const inset: Measure = params.fanInset ?? fanInset;
  const half: Measure = scaled<string>(0.5, cardWidth);
  const { pieces, moves, couplings } = fannedCards(
    { ...size, margin: params.margin ?? margin },
    {
      name: "fanPivot",
      turn: params.fanAngle ?? fanAngle,
      at: [
        difference<string>(half, inset),
        difference<string>(inset, scaled<string>(0.5, cardLength)),
      ],
      share: (card) => card / top,
    },
    cards,
    params.colors,
    (card) => (card < lower ? undefined : "cut"),
  );
  const packet = (middle: number, on?: string): IObjectPart.ISite =>
    bodyGrip([0, scaled<string>(middle, cardThickness), 0], "z+y", cardLength, half, {
      matter: "paper",
      ...(on !== undefined ? { on } : {}),
    });
  return declareObjectPart({
    kg,
    pieces,
    moves: {
      cut: {
        type: "slide",
        range: [0, params.cut ?? cut],
        at: [0, scaled<string>(lower, cardThickness), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
      ...moves,
    },
    sites: {
      leftHalf: packet(0.5 * lower),
      rightHalf: packet(0.5 * (lower + cards), "cut"),
      topCard: {
        on: "fanPivot",
        at: [0, scaled<string>(cards, cardThickness), 0],
        surface: { type: "rectangle", width: cardWidth, depth: cardLength },
        matter: "paper",
      },
    },
    rig: { couplings },
  });
}

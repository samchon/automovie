import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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
  const cards = params.cards ?? whole;
  const count = {
    name: "cards", value: cards, least: 2, reason: "A cut makes two packets.",
  };
  const lower = { dimension: "{stack.half}" } as const;
  const inset: Measure = params.fanInset ?? fanInset;
  const half: Measure = scaled<string>(0.5, cardWidth);
  const packet = (middle: Measure, on?: string): IObjectPart.ISite =>
    bodyGrip([0, scaled<string>(middle, cardThickness), 0], "z+y", cardLength, half, {
      matter: "paper",
      ...(on !== undefined ? { on } : {}),
    });
  return declareObjectPart({
    kg,
    pieces: {},
    groups: [fannedCards(
      { ...size, margin: params.margin ?? margin },
      {
        name: "fanPivot",
        turn: params.fanAngle ?? fanAngle,
        at: [
          difference<string>(half, inset),
          difference<string>(inset, scaled<string>(0.5, cardLength)),
        ],
      },
      count,
      params.colors,
      {
        moves: {
          cut: {
            type: "slide",
            range: [0, params.cut ?? cut],
            at: [0, scaled<string>(lower, cardThickness), 0],
            turn: OBJECT_TURNS.Y_TO_NEG_X,
          },
        },
        sites: {
          leftHalf: packet(scaled<string>(0.5, lower)),
          rightHalf: packet(scaled<string>(0.5, sum<string>(lower, cards)), "cut"),
          topCard: {
            on: "fanPivot",
            at: [0, scaled<string>(cards, cardThickness), 0],
            surface: { type: "rectangle", width: cardWidth, depth: cardLength },
            matter: "paper",
          },
        },
      },
    )],
  });
}

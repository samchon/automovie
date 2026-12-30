import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { fannedCards } from "./fannedCards";

type Measure = IObjectPart.Measure;

/** A player's cards in one stack with their backs up, which open evenly to both sides. */
export function declareCardHandPart(
  params: AutoMovieArchetypeTabletopSocialProps.ICardHandPartParams,
  reference: (typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE)["cardHand"],
): IAutoMoviePartAssembly {
  const { cards: whole, fanInset, fanAngle, margin, ...weighed } = reference;
  const { size, kg } = ownSizes(weighed, params, [params.cards]);
  const { cardWidth, cardLength, cardThickness, corner } = size;
  const cards = params.cards ?? whole;
  const count = {
    name: "cards", value: cards, least: 2, reason: "A fan needs at least two cards.",
  };
  const top = difference<never>(cards, 1);
  const end: Measure = scaled<string>(0.5, cardLength);
  const held: Measure = difference<string>(params.fanInset ?? fanInset, end);
  /** A short edge between the cut corners. */
  const edge: Measure = difference<string>(cardWidth, scaled<string>(2, corner));
  return declareObjectPart({
    kg,
    pieces: {},
    groups: [fannedCards(
      { ...size, margin: params.margin ?? margin },
      {
        name: "fan",
        turn: scaled<string>(0.5, params.fanAngle ?? fanAngle),
        at: [0, held],
      },
      count,
      params.colors,
      {
        sites: {
          pinch: bodyGrip(
            [0, scaled<string>(scaled<never>(0.5, cards), cardThickness), held],
            "x-z",
            edge,
            scaled<string>(scaled<never>(0.5, cards), cardThickness),
            { matter: "paper" },
          ),
          mouth: bodyGrip(
            [0, scaled<string>(sum<never>(top, 0.5), cardThickness), end],
            "x+z",
            edge,
            scaled<string>(0.5, cardThickness),
            { matter: "paper", on: "fan" },
          ),
        },
      },
    )],
  });
}

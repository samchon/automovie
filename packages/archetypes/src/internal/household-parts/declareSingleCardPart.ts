import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { cardPieces } from "./cardPieces";

type Measure = IObjectPart.Measure;

/** One card of a deck, flat with its back up, with the places that other cards and hands need. */
export function declareSingleCardPart(
  params: Omit<AutoMovieArchetypeTabletopSocialProps.ISingleCardPartParams, "kind">,
  reference: (typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE)["singleCard"],
): IAutoMoviePartAssembly {
  const { fanInset, margin, ...weighed } = reference;
  const { size, kg } = ownSizes(weighed, params);
  const { cardWidth, cardLength, cardThickness, corner } = size;
  const inset: Measure = params.fanInset ?? fanInset;
  const side: Measure = scaled<string>(0.5, cardWidth);
  const end: Measure = scaled<string>(0.5, cardLength);
  const middle: Measure = scaled<string>(0.5, cardThickness);
  const pivot: readonly [Measure, Measure] = [
    difference<string>(side, inset),
    difference<string>(inset, end),
  ];
  const paper = { matter: "paper" } as const;
  const flat = { type: "rectangle", width: cardWidth, depth: cardLength } as const;
  return declareObjectPart({
    kg,
    pieces: cardPieces({ ...size, margin: params.margin ?? margin }, 0, params.colors),
    sites: {
      rest: { ...paper, turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: flat },
      top: { ...paper, at: [0, cardThickness, 0], surface: flat },
      pivot: {
        ...paper,
        at: [pivot[0], 0, pivot[1]],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
      },
      pivotTop: {
        ...paper,
        at: [pivot[0], cardThickness, pivot[1]],
        surface: { type: "point" },
      },
      sides: bodyGrip([0, middle, 0], "z+y", cardLength, side, paper),
      ends: bodyGrip([0, middle, 0], "x+y", cardWidth, end, paper),
      mouth: bodyGrip(
        [0, middle, end],
        "x+z",
        difference<string>(cardWidth, scaled<string>(2, corner)),
        middle,
        paper,
      ),
    },
  });
}

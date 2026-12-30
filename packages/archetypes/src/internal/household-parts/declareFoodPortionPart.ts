import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFoodPortion } from "../../models/props/household/AutoMovieArchetypeFoodPortion";
import { scaled } from "../authored-measures/scaled";
import { FOOD_PORTION_COLORS } from "../handheld-accessories/FOOD_PORTION_COLORS";
import { FOOD_PORTION_SIZES } from "../handheld-accessories/FOOD_PORTION_SIZES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

/** A slab of food on its underside. */
export function declareFoodPortionPart(
  params: AutoMovieArchetypeFoodPortion.IPartParams,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeFoodPortion.Kind = params.kind ?? "steak";
  const { size, kg } = ownSizes({ ...FOOD_PORTION_SIZES[kind] }, params);
  const { width, height, depth } = size;
  const face: IObjectPart.ISite["surface"] = { type: "rectangle", width, depth };
  return declareObjectPart({
    kg,
    pieces: {
      portion: boxPiece([width, height, depth], {
        matter: "food",
        yields: params.squeeze,
        color: params.color ?? FOOD_PORTION_COLORS[kind],
        at: [0, scaled<string>(0.5, height), 0],
        bevel: scaled<string>(0.15, height),
      }),
    },
    sites: {
      top: { at: [0, height, 0], surface: face, matter: "food" },
      pick: { at: [0, height, 0], surface: { type: "point" }, matter: "food" },
      rest: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: face, matter: "food" },
    },
  });
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { BOXING_GLOVE_BANDS } from "./BOXING_GLOVE_BANDS";
import { BOXING_GLOVE_UNITS } from "./BOXING_GLOVE_UNITS";
import { BOXING_GLOVE_WEIGHTS } from "./BOXING_GLOVE_WEIGHTS";
import { declareBoxingGlove } from "./declareBoxingGlove";

/** Declare a boxing glove. */
export function createBoxingGloveArchetype(
  params: AutoMovieArchetypeBoxingGlove.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBoxingGlove.Affordance,
  AutoMovieArchetypeBoxingGlove.Dimension
> {
  return declareBoxingGlove({
    family: "boxingGlove",
    units: BOXING_GLOVE_UNITS,
    seed,
    fixed: { width: params.width, height: params.height, length: params.length, cuff: params.cuff },
    limits: {
      width: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured fist width across the knuckles." },
    },
    bands: BOXING_GLOVE_BANDS,
    choices: {
      weight: {
        value: params.weight,
        options: {
          "8oz": { figures: BOXING_GLOVE_WEIGHTS["8oz"] },
          "10oz": { figures: BOXING_GLOVE_WEIGHTS["10oz"] },
          "12oz": { figures: BOXING_GLOVE_WEIGHTS["12oz"] },
        },
      },
    },
  }, params);
}

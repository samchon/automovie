import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { BOXING_GLOVE_BANDS } from "./BOXING_GLOVE_BANDS";
import { BOXING_GLOVE_UNITS } from "./BOXING_GLOVE_UNITS";
import { BOXING_GLOVE_WEIGHTS } from "./BOXING_GLOVE_WEIGHTS";
import { declareBoxingGlove } from "./declareBoxingGlove";

/** Draw and compile a boxing glove. */
export function createBoxingGloveArchetype(
  params: AutoMovieArchetypeBoxingGlove.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBoxingGlove.Affordance,
  AutoMovieArchetypeBoxingGlove.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBoxingGlove.Dimension,
    { weight: AutoMovieArchetypeBoxingGlove.Weight }
  >({
    family: "boxingGlove",
    units: BOXING_GLOVE_UNITS,
    seed,
    fixed: params,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBoxingGlove(dimensions.value, params.id),
  );
}

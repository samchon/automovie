import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { ARROW_BANDS } from "./ARROW_BANDS";
import { ARROW_MODELS } from "./ARROW_MODELS";
import { ARROW_UNITS } from "./ARROW_UNITS";
import { declareArrow } from "./declareArrow";

/** Draw and compile one of the two historical war arrows. */
export function createArrowArchetype(
  params: AutoMovieArchetypeArrow.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeArrow.Affordance,
  AutoMovieArchetypeArrow.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "arrow",
    units: ARROW_UNITS,
    seed,
    fixed: params,
    bands: ARROW_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          westminster: { figures: ARROW_MODELS.westminster },
          az472: { figures: ARROW_MODELS.az472 },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareArrow(dimensions.value, params.id));
}

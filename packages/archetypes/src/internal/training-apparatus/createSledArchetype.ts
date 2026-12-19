import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { SLED_BANDS } from "./SLED_BANDS";
import { SLED_MODELS } from "./SLED_MODELS";
import { SLED_UNITS } from "./SLED_UNITS";
import { declareSled } from "./declareSled";

/** Draw and compile a push sled. */
export function createSledArchetype(
  params: AutoMovieArchetypeSled.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSled.Affordance,
  AutoMovieArchetypeSled.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSled.Dimension,
    { model: AutoMovieArchetypeSled.Model }
  >({
    family: "sled",
    units: SLED_UNITS,
    seed,
    fixed: params,
    bands: SLED_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          Slice: { figures: SLED_MODELS.Slice },
          "Echo Dog": { figures: SLED_MODELS["Echo Dog"] },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSled(dimensions.value, params.id));
}

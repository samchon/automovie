import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { SWING_BANDS } from "./SWING_BANDS";
import { SWING_UNITS } from "./SWING_UNITS";
import { declareSwing } from "./declareSwing";

/** Draw and compile a playground swing's fixed frame. */
export function createSwingArchetype(
  params: AutoMovieArchetypeSwing.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSwing.Affordance,
  AutoMovieArchetypeSwing.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSwing.Dimension,
    object
  >({
    family: "swing",
    units: SWING_UNITS,
    seed,
    fixed: params,
    bands: SWING_BANDS,
    constraints: [
      {
        terms: { pivot: 1, clearance: -1, grip: -1 },
        minimum: 0,
        reason: "the seat must hang below the chain grips under the beam",
      },
    ],
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSwing(dimensions.value, params.id));
}

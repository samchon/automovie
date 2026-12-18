import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { STAGE_FOOTWEAR_BANDS } from "./STAGE_FOOTWEAR_BANDS";
import { declareStageFootwear } from "./declareStageFootwear";

/** Draw and compile an open stage shoe or sock. */
export function createStageFootwearArchetype(
  params: AutoMovieArchetypeStageFootwear.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageFootwear.Affordance,
  AutoMovieArchetypeStageFootwear.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeStageFootwear.Dimension,
    { kind: AutoMovieArchetypeStageFootwear.Kind }
  >({
    family: "stageFootwear",
    units: { length: "m", width: "m", height: "m" },
    seed,
    fixed: params,
    bands: STAGE_FOOTWEAR_BANDS,
    choices: { kind: { value: params.kind, options: { shoe: {}, sock: {} } } },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageFootwear(dimensions.value, params.id),
  );
}

import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { STAGE_JACKET_BANDS } from "./STAGE_JACKET_BANDS";
import { declareStageJacket } from "./declareStageJacket";

/** Draw and compile an open-front short-sleeve stage jacket. */
export function createStageJacketArchetype(
  params: AutoMovieArchetypeStageJacket.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageJacket.Affordance,
  AutoMovieArchetypeStageJacket.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageJacket.Dimension>({
      family: "stageJacket",
      units: {
        width: "m",
        depth: "m",
        length: "m",
        sleeveWidth: "m",
        sleeveLength: "m",
        zipTravel: "m",
      },
      seed,
      fixed: params,
      bands: STAGE_JACKET_BANDS,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageJacket(dimensions.value, params.id),
  );
}

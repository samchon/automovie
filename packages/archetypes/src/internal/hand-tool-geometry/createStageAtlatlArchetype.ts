import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageAtlatl } from "../../props/equipment/AutoMovieArchetypeStageAtlatl";
import { THROWERS_BANDS } from "../handheld-accessories/THROWERS_BANDS";
import { declareStageAtlatl } from "./declareStageAtlatl";

/** Draw and compile an atlatl. */
export function createStageAtlatlArchetype(
  params: AutoMovieArchetypeStageAtlatl.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageAtlatl.Affordance,
  AutoMovieArchetypeStageAtlatl.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageAtlatl.Dimension>({
      family: "longTool",
      units: {
        length: "m",
        width: "m",
        spurSetback: "m",
        gripSetback: "m",
        mass: "kg",
      },
      seed,
      fixed: params,
      bands: THROWERS_BANDS.atlatl,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageAtlatl(dimensions.value, params.id),
  );
}

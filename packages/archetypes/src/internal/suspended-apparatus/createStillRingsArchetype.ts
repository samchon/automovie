import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { STILL_RINGS_BANDS } from "./STILL_RINGS_BANDS";
import { STILL_RINGS_UNITS } from "./STILL_RINGS_UNITS";
import { declareStillRings } from "./declareStillRings";

/** Draw and compile a competition still-rings frame. */
export function createStillRingsArchetype(
  params: AutoMovieArchetypeStillRings.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStillRings.Affordance,
  AutoMovieArchetypeStillRings.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "stillRings",
    units: STILL_RINGS_UNITS,
    seed,
    fixed: params,
    bands: STILL_RINGS_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStillRings(dimensions.value, params.id),
  );
}

import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { INSECT_BANDS } from "./INSECT_BANDS";
import { INSECT_UNITS } from "./INSECT_UNITS";
import { declareInsect } from "./declareInsect";

/** Draw and compile the standing honey bee with its wings spread at mid-stroke. */
export function createInsect(
  params: AutoMovieArchetypeInsect.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeInsect.Affordance,
  AutoMovieArchetypeInsect.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "insect",
    units: INSECT_UNITS,
    seed,
    fixed: params,
    bands: INSECT_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareInsect(dimensions.value, params.id));
}

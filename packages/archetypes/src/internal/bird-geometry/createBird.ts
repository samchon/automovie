import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { BIRD_BANDS } from "./BIRD_BANDS";
import { BIRD_UNITS } from "./BIRD_UNITS";
import { declareBird } from "./declareBird";

/** Draw and compile the standing bird with its wings spread on their hinges. */
export function createBird(
  params: AutoMovieArchetypeBird.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBird.Affordance,
  AutoMovieArchetypeBird.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "bird",
    units: BIRD_UNITS,
    seed,
    fixed: params,
    bands: BIRD_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareBird(dimensions.value, params.id));
}

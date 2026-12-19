import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { FISH_BANDS } from "./FISH_BANDS";
import { FISH_UNITS } from "./FISH_UNITS";
import { declareFish } from "./declareFish";

/** Draw and compile the straight fish on its chain of hinges. */
export function createFish(
  params: AutoMovieArchetypeFish.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFish.Affordance,
  AutoMovieArchetypeFish.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "fish",
    units: FISH_UNITS,
    seed,
    fixed: params,
    bands: FISH_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareFish(dimensions.value, params.id));
}

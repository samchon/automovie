import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeSeesaw } from "../../architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { SEESAW_BANDS } from "./SEESAW_BANDS";
import { SEESAW_UNITS } from "./SEESAW_UNITS";
import { declareSeesaw } from "./declareSeesaw";

/** Draw and compile a playground seesaw's post. */
export function createSeesawArchetype(
  params: AutoMovieArchetypeSeesaw.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSeesaw.Affordance,
  AutoMovieArchetypeSeesaw.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSeesaw.Dimension,
    object
  >({
    family: "seesaw",
    units: SEESAW_UNITS,
    seed,
    fixed: params,
    bands: SEESAW_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSeesaw(dimensions.value, params.id));
}

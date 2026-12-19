import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { PELL_BANDS } from "./PELL_BANDS";
import { PELL_UNITS } from "./PELL_UNITS";
import { declarePell } from "./declarePell";

/** Draw and compile a pell. */
export function createPellArchetype(
  params: AutoMovieArchetypePell.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePell.Affordance,
  AutoMovieArchetypePell.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "pell",
    units: PELL_UNITS,
    seed,
    fixed: params,
    bands: PELL_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declarePell(dimensions.value, params.id));
}

import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { TIGHTROPE_BANDS } from "./TIGHTROPE_BANDS";
import { TIGHTROPE_UNITS } from "./TIGHTROPE_UNITS";
import { declareTightrope } from "./declareTightrope";

/** Draw and compile a tightrope or slackline between two posts. */
export function createTightrope(
  params: AutoMovieArchetypeTightrope.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "tightrope",
    units: TIGHTROPE_UNITS,
    seed,
    fixed: params,
    bands: TIGHTROPE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareTightrope(dimensions.value, params.id),
  );
}

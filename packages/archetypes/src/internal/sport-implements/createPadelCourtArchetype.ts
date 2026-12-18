import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { declarePadelCourt } from "./declarePadelCourt";

/** Compile a padel court at the International Padel Federation's dimensions. */
export function createPadelCourtArchetype(
  params: AutoMovieArchetypePadelCourt.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePadelCourt.Affordance,
  never
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<never>({
    family: "padelCourt",
    units: {},
    seed,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePadelCourt(dimensions.value, params.id),
  );
}

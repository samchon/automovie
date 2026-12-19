import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { declareFootballFlag } from "./declareFootballFlag";

/** Compile one flag of a flag football belt. */
export function createFootballFlagArchetype(
  params: AutoMovieArchetypeFootballFlag.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFootballFlag.Affordance,
  never
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<never>({
    family: "footballFlag",
    units: {},
    seed,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFootballFlag(dimensions.value, params.id),
  );
}

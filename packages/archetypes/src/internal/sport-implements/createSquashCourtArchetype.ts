import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { declareSquashCourt } from "./declareSquashCourt";

/** Compile a singles squash court at the World Squash Federation's dimensions. */
export function createSquashCourtArchetype(
  params: AutoMovieArchetypeSquashCourt.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSquashCourt.Affordance,
  never
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<never>({
    family: "squashCourt",
    units: {},
    seed,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSquashCourt(dimensions.value, params.id),
  );
}

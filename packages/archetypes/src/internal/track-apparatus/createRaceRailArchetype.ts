import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeRaceRail } from "../../sport/field/AutoMovieArchetypeRaceRail";
import { declareRaceRail } from "./declareRaceRail";

/** Draw and compile a racecourse's inner rail. */
export function createRaceRailArchetype(
  params: AutoMovieArchetypeRaceRail.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRaceRail.Affordance,
  AutoMovieArchetypeRaceRail.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeRaceRail.Dimension>({
      family: "raceRail",
      units: AutoMovieArchetypeRaceRail.UNITS,
      seed,
      fixed: params,
      bands: AutoMovieArchetypeRaceRail.BANDS,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRaceRail(dimensions.value, params.id),
  );
}

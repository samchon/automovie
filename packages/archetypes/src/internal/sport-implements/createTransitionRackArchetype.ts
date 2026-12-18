import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { TRANSITION_RACK_BANDS } from "./TRANSITION_RACK_BANDS";
import { TRANSITION_RACK_UNITS } from "./TRANSITION_RACK_UNITS";
import { declareTransitionRack } from "./declareTransitionRack";

/** Draw and compile one bay of a triathlon transition rack. */
export function createTransitionRackArchetype(
  params: AutoMovieArchetypeTransitionRack.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTransitionRack.Affordance,
  AutoMovieArchetypeTransitionRack.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "transitionRack",
    units: TRANSITION_RACK_UNITS,
    seed,
    fixed: params,
    bands: TRANSITION_RACK_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareTransitionRack(dimensions.value, params.id),
  );
}

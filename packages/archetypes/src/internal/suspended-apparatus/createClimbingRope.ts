import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { CLIMBING_ROPE_BANDS } from "./CLIMBING_ROPE_BANDS";
import { CLIMBING_ROPE_UNITS } from "./CLIMBING_ROPE_UNITS";
import { declareClimbingRope } from "./declareClimbingRope";

/** Draw and compile a climbing rope. */
export function createClimbingRope(
  params: AutoMovieArchetypeClimbingRope.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeClimbingRope.Affordance,
  AutoMovieArchetypeClimbingRope.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "climbingRope",
    units: CLIMBING_ROPE_UNITS,
    seed,
    fixed: params,
    bands: CLIMBING_ROPE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareClimbingRope(dimensions.value, params.id),
  );
}

import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { CLIMBING_HOLD_BANDS } from "./CLIMBING_HOLD_BANDS";
import { CLIMBING_HOLD_UNITS } from "./CLIMBING_HOLD_UNITS";
import { declareClimbingHold } from "./declareClimbingHold";

/** Draw and compile a wall-mounted climbing ledge. */
export function createClimbingHoldArchetype(
  params: AutoMovieArchetypeClimbingHold.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeClimbingHold.Affordance,
  AutoMovieArchetypeClimbingHold.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeClimbingHold.Dimension,
    object
  >({
    family: "climbingHold",
    units: CLIMBING_HOLD_UNITS,
    seed,
    fixed: params,
    bands: CLIMBING_HOLD_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareClimbingHold(dimensions.value, params.id),
  );
}

import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBasketballHoop } from "../../sport/court/AutoMovieArchetypeBasketballHoop";
import { GOAL_BANDS } from "../sport-implements/GOAL_BANDS";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { declareBasketballHoop } from "./declareBasketballHoop";

/** Draw and compile a basketball hoop. */
export function createBasketballHoopArchetype(
  params: AutoMovieArchetypeBasketballHoop.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBasketballHoop.Affordance,
  AutoMovieArchetypeBasketballHoop.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "goal",
    units: GOAL_BUILD_UNITS,
    seed,
    fixed: params,
    bands: GOAL_BANDS.basketballHoop,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBasketballHoop(dimensions.value, params.id),
  );
}

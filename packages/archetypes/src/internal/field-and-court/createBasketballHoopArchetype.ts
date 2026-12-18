import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { declareBasketballHoop } from "./declareBasketballHoop";
import { drawGoal } from "./drawGoal";

/** Draw and compile a basketball hoop. */
export function createBasketballHoopArchetype(
  params: AutoMovieArchetypeBasketballHoop.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBasketballHoop.Affordance,
  AutoMovieArchetypeBasketballHoop.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawGoal<Record<string, string>>("basketballHoop", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBasketballHoop(dimensions.value, params.id),
  );
}

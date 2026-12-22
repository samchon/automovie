import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { declareFieldGoal } from "./declareFieldGoal";
import { drawGoal } from "./drawGoal";

/** Declare a rectangular goal. */
export function createFieldGoalArchetype(
  params: AutoMovieArchetypeFieldGoal.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  return declareFieldGoal(drawGoal(params.kind, params, seed), params, params.kind);
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { FIELD_GOAL_FRAMES } from "./FIELD_GOAL_FRAMES";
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
  const { sizes, pocket: own, mesh: _mesh, ...fixed } = params;
  const pocket =
    own === null ? null : { ...FIELD_GOAL_FRAMES[params.kind].pocket, ...own };
  return declareFieldGoal(
    drawGoal(
      params.kind,
      fixed,
      seed,
      sizes,
      undefined,
      pocket === null ? undefined : pocket.base - pocket.crest,
    ),
    params,
    params.kind,
    pocket,
  );
}

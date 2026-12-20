import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { declareTennisNet } from "./declareTennisNet";
import { drawGoal } from "./drawGoal";

/** Declare a tennis net. */
export function createTennisNetArchetype(
  params: AutoMovieArchetypeTennisNet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  return declareTennisNet(drawGoal("tennisNet", params, seed), params);
}

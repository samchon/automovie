import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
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
  const { sizes, build: _build, mesh: _mesh, netDensity: _density, ...fixed } = params;
  return declareTennisNet(drawGoal("tennisNet", fixed, seed, sizes), params);
}

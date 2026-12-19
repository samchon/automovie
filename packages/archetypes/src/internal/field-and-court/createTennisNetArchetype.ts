import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { declareTennisNet } from "./declareTennisNet";
import { drawGoal } from "./drawGoal";

/** Draw and compile a tennis net. */
export function createTennisNetArchetype(
  params: AutoMovieArchetypeTennisNet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeTennisNet.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawGoal<Record<string, string>>("tennisNet", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareTennisNet(dimensions.value, params.id),
  );
}

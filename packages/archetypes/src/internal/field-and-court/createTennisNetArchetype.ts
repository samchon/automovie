import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTennisNet } from "../../sport/court/AutoMovieArchetypeTennisNet";
import { GOAL_BANDS } from "../sport-implements/GOAL_BANDS";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { declareTennisNet } from "./declareTennisNet";

/** Draw and compile a tennis net. */
export function createTennisNetArchetype(
  params: AutoMovieArchetypeTennisNet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeTennisNet.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "goal",
    units: GOAL_BUILD_UNITS,
    seed,
    fixed: params,
    bands: GOAL_BANDS.tennisNet,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareTennisNet(dimensions.value, params.id),
  );
}

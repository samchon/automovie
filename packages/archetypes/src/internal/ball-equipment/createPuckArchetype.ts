import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypePuck } from "../../sport/ball/AutoMovieArchetypePuck";
import { BALL_BUILD_BANDS } from "./BALL_BUILD_BANDS";
import { BALL_BUILD_UNITS } from "./BALL_BUILD_UNITS";
import { declarePuck } from "./declarePuck";

/** Draw and compile an ice hockey puck. */
export function createPuckArchetype(
  params: AutoMovieArchetypePuck.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePuck.Affordance,
  AutoMovieArchetypePuck.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "ball",
    units: BALL_BUILD_UNITS,
    seed,
    fixed: params,
    bands: BALL_BUILD_BANDS.puck,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declarePuck(dimensions.value, params.id));
}

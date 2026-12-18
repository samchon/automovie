import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypePuck } from "../../sport/ball/AutoMovieArchetypePuck";
import { declarePuck } from "./declarePuck";
import { drawBall } from "./drawBall";

/** Draw and compile an ice hockey puck. */
export function createPuckArchetype(
  params: AutoMovieArchetypePuck.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePuck.Affordance,
  AutoMovieArchetypePuck.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBall("puck", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declarePuck(dimensions.value, params.id));
}

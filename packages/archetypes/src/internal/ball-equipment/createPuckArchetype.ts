import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePuck } from "../../models/sport/ball/AutoMovieArchetypePuck";
import { declarePuck } from "./declarePuck";
import { drawBall } from "./drawBall";

/** Declare an ice hockey puck. */
export function createPuckArchetype(
  params: AutoMovieArchetypePuck.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePuck.Affordance,
  AutoMovieArchetypePuck.Dimension | "circumference" | "wall" | "rebound"
> {
  return declarePuck(drawBall("puck", params, seed), params);
}

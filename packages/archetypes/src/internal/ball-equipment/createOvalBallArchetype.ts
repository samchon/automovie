import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { declareOvalBall } from "./declareOvalBall";
import { drawBall } from "./drawBall";

/** Declare a rugby or an American football, rugby by default. */
export function createOvalBallArchetype(
  params: AutoMovieArchetypeOvalBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeOvalBall.Affordance,
  AutoMovieArchetypeOvalBall.Dimension
> {
  const kind: AutoMovieArchetypeOvalBall.Kind = params.kind ?? "rugby";
  return declareOvalBall(drawBall(kind, params, seed), params, kind);
}

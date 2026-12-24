import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { declareOvalBall } from "./declareOvalBall";
import { drawBall } from "./drawBall";

/** Declare a rugby or an American football. */
export function createOvalBallArchetype(
  params: AutoMovieArchetypeOvalBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeOvalBall.Affordance,
  AutoMovieArchetypeOvalBall.Dimension | "rebound"
> {
  return declareOvalBall(
    drawBall(params.kind, params, seed),
    params,
    params.kind,
  );
}

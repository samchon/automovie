import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { declareSphericalBall } from "./declareSphericalBall";
import { drawBall } from "./drawBall";

/** Declare a spherical ball. */
export function createSphericalBallArchetype(
  params: AutoMovieArchetypeSphericalBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSphericalBall.Affordance,
  AutoMovieArchetypeSphericalBall.Dimension | "length"
> {
  return declareSphericalBall(
    drawBall(params.kind, params, seed),
    params,
    params.kind,
  );
}

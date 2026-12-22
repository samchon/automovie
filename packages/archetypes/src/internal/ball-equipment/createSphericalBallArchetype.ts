import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { declareSphericalBall } from "./declareSphericalBall";
import { drawBall } from "./drawBall";

/** Declare a spherical ball, a football by default. */
export function createSphericalBallArchetype(
  params: AutoMovieArchetypeSphericalBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSphericalBall.Affordance,
  AutoMovieArchetypeSphericalBall.Dimension | "length"
> {
  const kind: AutoMovieArchetypeSphericalBall.Kind = params.kind ?? "football";
  return declareSphericalBall(drawBall(kind, params, seed), params, kind);
}

import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { declareSphericalBall } from "./declareSphericalBall";
import { drawBall } from "./drawBall";

/** Draw and compile a spherical ball, a football by default. */
export function createSphericalBallArchetype(
  params: AutoMovieArchetypeSphericalBall.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSphericalBall.Affordance,
  AutoMovieArchetypeSphericalBall.Dimension
> {
  const kind: AutoMovieArchetypeSphericalBall.Kind = params.kind ?? "football";
  if (!AutoMovieArchetypeSphericalBall.KINDS.includes(kind))
    return refuseArchetypeVariant(
      "ball",
      "kind",
      kind,
      AutoMovieArchetypeSphericalBall.KINDS,
    );
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBall(kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSphericalBall(dimensions.value, params),
  );
}

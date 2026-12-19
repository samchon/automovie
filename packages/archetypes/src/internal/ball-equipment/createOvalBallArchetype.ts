import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { declareOvalBall } from "./declareOvalBall";
import { drawBall } from "./drawBall";

/** Draw and compile a rugby or an American football, rugby by default. */
export function createOvalBallArchetype(
  params: AutoMovieArchetypeOvalBall.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeOvalBall.Affordance,
  AutoMovieArchetypeOvalBall.Dimension
> {
  const kind: AutoMovieArchetypeOvalBall.Kind = params.kind ?? "rugby";
  if (!AutoMovieArchetypeOvalBall.KINDS.includes(kind))
    return refuseArchetypeVariant(
      "ball",
      "kind",
      kind,
      AutoMovieArchetypeOvalBall.KINDS,
    );
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBall(kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareOvalBall(dimensions.value, params.id),
  );
}

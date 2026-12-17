import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeOvalBall } from "../../sport/equipment/AutoMovieArchetypeOvalBall";
import { BALL_BUILD_BANDS } from "./BALL_BUILD_BANDS";
import { BALL_BUILD_UNITS } from "./BALL_BUILD_UNITS";
import { declareOvalBall } from "./declareOvalBall";

/** Draw and compile a rugby or an American football, rugby by default. */
export function createOvalBallArchetype(
  params: AutoMovieArchetypeOvalBall.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeOvalBall.Affordance,
  AutoMovieArchetypeOvalBall.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeOvalBall.Dimension,
    { kind: AutoMovieArchetypeOvalBall.Kind }
  >({
    family: "ball",
    units: BALL_BUILD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? "rugby",
        options: {
          rugby: { bands: BALL_BUILD_BANDS.rugby },
          americanFootball: { bands: BALL_BUILD_BANDS.americanFootball },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareOvalBall(dimensions.value, params.id),
  );
}

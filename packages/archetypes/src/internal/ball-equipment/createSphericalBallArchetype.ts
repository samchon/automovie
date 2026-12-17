import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeSphericalBall } from "../../sport/equipment/AutoMovieArchetypeSphericalBall";
import { BALL_BUILD_BANDS } from "./BALL_BUILD_BANDS";
import { BALL_BUILD_UNITS } from "./BALL_BUILD_UNITS";
import { declareSphericalBall } from "./declareSphericalBall";

/** Draw and compile a spherical ball, a football by default. */
export function createSphericalBallArchetype(
  params: AutoMovieArchetypeSphericalBall.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSphericalBall.Affordance,
  AutoMovieArchetypeSphericalBall.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSphericalBall.Dimension,
    { kind: AutoMovieArchetypeSphericalBall.Kind }
  >({
    family: "ball",
    units: BALL_BUILD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? "football",
        options: Object.fromEntries(
          AutoMovieArchetypeSphericalBall.KINDS.map((kind) => [
            kind,
            { bands: BALL_BUILD_BANDS[kind] },
          ]),
        ) as Record<
          AutoMovieArchetypeSphericalBall.Kind,
          IAutoMovieModelOption<AutoMovieArchetypeSphericalBall.Dimension>
        >,
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSphericalBall(dimensions.value, params),
  );
}

import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { THROWING_CIRCLE_BANDS } from "./THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_UNITS } from "./THROWING_CIRCLE_UNITS";
import { declareThrowingCircle } from "./declareThrowingCircle";

/** Draw and compile a field event's throwing place. */
export function createThrowingCircleArchetype(
  params: AutoMovieArchetypeThrowingCircle.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeThrowingCircle.Affordance,
  AutoMovieArchetypeThrowingCircle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeThrowingCircle.Dimension,
    { event: AutoMovieArchetypeThrowingCircle.Event }
  >({
    family: "throwingCircle",
    units: THROWING_CIRCLE_UNITS,
    seed,
    fixed: params,
    choices: {
      event: {
        value: params.event,
        options: {
          shot: { bands: THROWING_CIRCLE_BANDS.shot },
          hammer: { bands: THROWING_CIRCLE_BANDS.hammer },
          discus: { bands: THROWING_CIRCLE_BANDS.discus },
          javelin: { bands: THROWING_CIRCLE_BANDS.javelin },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareThrowingCircle(dimensions.value, params.id),
  );
}

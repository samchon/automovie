import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { THROWING_CIRCLE_BANDS } from "./THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_UNITS } from "./THROWING_CIRCLE_UNITS";
import { declareThrowingCircle } from "./declareThrowingCircle";

/** Declare a field event's throwing place. */
export function createThrowingCircleArchetype(
  params: AutoMovieArchetypeThrowingCircle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeThrowingCircle.Affordance,
  AutoMovieArchetypeThrowingCircle.Dimension
> {
  return declareThrowingCircle({
    family: "throwingCircle",
    units: THROWING_CIRCLE_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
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
  }, params);
}

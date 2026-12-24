import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { KETTLEBELL_BANDS } from "./KETTLEBELL_BANDS";
import { KETTLEBELL_UNITS } from "./KETTLEBELL_UNITS";
import { declareKettlebell } from "./declareKettlebell";

/** Declare a kettlebell. */
export function createKettlebellArchetype(
  params: AutoMovieArchetypeKettlebell.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKettlebell.Affordance,
  AutoMovieArchetypeKettlebell.Dimension
> {
  const published = statedOrPublished<AutoMovieArchetypeKettlebell.Dimension>(
    KETTLEBELL_BANDS.competition,
    KETTLEBELL_UNITS,
    params,
  );
  return declareKettlebell({
    family: "kettlebell",
    units: KETTLEBELL_UNITS,
    seed,
    fixed: {
      height: params.height, diameter: params.diameter, mass: params.mass,
      window: params.window, handleDiameter: params.handleDiameter, base: params.base,
    },
    bands: published.bands,
    limits: {
      ...published.limits,
      diameter: { minimum: 0, maximum: null, open: "minimum", required: true, unit: "m", source: "Measured bell diameter." },
      window: { minimum: 0, maximum: null, open: "minimum", required: true, unit: "m", source: "Clear handle span." },
      ...(params.base === undefined ? {} : {
        base: {
          minimum: 0, maximum: "diameter", open: "both", required: true, unit: "m",
          source: "A flat foot narrower than the bell.",
        } as const,
      }),
    },
  }, params);
}

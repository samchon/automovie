import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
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
  return declareKettlebell({
    family: "kettlebell",
    units: KETTLEBELL_UNITS,
    seed,
    fixed: {
      height: params.height, diameter: params.diameter, mass: params.mass,
      window: params.window, handleDiameter: params.handleDiameter,
    },
    limits: {
      diameter: { minimum: 0, maximum: null, open: "minimum", required: true, unit: "m", source: "Measured bell diameter." },
      window: { minimum: 0, maximum: null, open: "minimum", required: true, unit: "m", source: "Clear handle span." },
    },
    constraints: [
      { terms: { window: 1, handleDiameter: 2, diameter: -1 }, maximum: 0, reason: "Both horns must meet the body." },
      { terms: { diameter: 1, handleDiameter: 1, height: -1 }, maximum: 0, reason: "The handle must clear the body." },
    ],
    choices: {
      kind: {
        value: params.kind ?? "competition",
        options: { competition: { bands: KETTLEBELL_BANDS.competition } },
      },
    },
  }, params);
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { STILT_UNITS } from "./STILT_UNITS";
import { declareStilt } from "./declareStilt";

/** Declare a walking stilt. */
export function createStilt(
  params: AutoMovieArchetypeStilt.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStilt.Affordance,
  AutoMovieArchetypeStilt.Dimension
> {
  const { id, location, ...fixed } = params;
  return declareStilt({
    family: "stilt",
    units: STILT_UNITS,
    seed,
    fixed,
    limits: {
      height: { required: true, minimum: "platform", maximum: null, open: "minimum", unit: "m", source: "Measured height of the installed apparatus." },
      length: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured length of the installed apparatus." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of the installed apparatus." },
      width: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured width of the installed apparatus." },
      platform: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured platform of the installed apparatus." },
      poleDiameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured poleDiameter of the installed apparatus." },
    },
    constraints: [
      { terms: { width: 1, poleDiameter: -1 }, minimum: 0, reason: "The platform covers the pole across its width." },
      { terms: { length: 1, poleDiameter: -1 }, minimum: 0, reason: "The platform covers the pole heel to toe." },
    ],
  }, { id, location });
}

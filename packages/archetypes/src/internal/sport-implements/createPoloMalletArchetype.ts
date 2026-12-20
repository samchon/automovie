import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { POLO_MALLET_UNITS } from "./POLO_MALLET_UNITS";
import { declarePoloMallet } from "./declarePoloMallet";

/** Declare a polo mallet. */
export function createPoloMalletArchetype(
  params: AutoMovieArchetypePoloMallet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePoloMallet.Affordance,
  AutoMovieArchetypePoloMallet.Dimension
> {
  return declarePoloMallet({
    family: "poloMallet",
    units: POLO_MALLET_UNITS,
    seed,
    limits: {
      length: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure length in metres." },
      headDiameter: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure headDiameter in metres." },
      headLength: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure headLength in metres." },
      gripDiameter: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure gripDiameter in metres." },
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
  }, params);
}

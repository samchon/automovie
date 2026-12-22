import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { FLOWER_BANDS } from "./FLOWER_BANDS";
import { FLOWER_PROPORTIONS } from "./FLOWER_PROPORTIONS";
import { FLOWER_UNITS } from "./FLOWER_UNITS";
import { declareFlower } from "./declareFlower";

const MASS_LIMIT: IAutoMovieModelLimit<AutoMovieArchetypeFlower.Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "kg",
  source:
    "Supply the live oxeye daisy shoot mass in kilograms; Stutz et al. (2018), PLoS ONE 13:e0190705, S1 Data records only dry aboveground biomass.",
};

/** Declare an oxeye daisy. */
export function createFlower(
  params: AutoMovieArchetypeFlower.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFlower.Affordance,
  AutoMovieArchetypeFlower.Dimension
> {
  return declareFlower(
    {
      family: "flower",
      units: FLOWER_UNITS,
      seed,
      fixed: { ...params, tilt: FLOWER_PROPORTIONS.tilt },
      bands: FLOWER_BANDS,
      limits: { mass: MASS_LIMIT },
      laws: {
        radius: { operator: "*", left: 0.5, right: { dimension: "bloom" } },
        incline: { operator: "-", left: 90, right: { dimension: "tilt" } },
        rise: { type: "projection", length: "radius", angle: "incline" },
      },
    },
    params.location,
    params.id,
  );
}

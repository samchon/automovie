import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { HEAVY_BAG_UNITS } from "./HEAVY_BAG_UNITS";
import { declareHeavyBag } from "./declareHeavyBag";

/** Declare a hanging heavy bag. */
export function createHeavyBagArchetype(
  params: AutoMovieArchetypeHeavyBag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHeavyBag.Affordance,
  AutoMovieArchetypeHeavyBag.Dimension
> {
  const { id, location, ...fixed } = params;
  return declareHeavyBag({
    family: "heavyBag",
    units: HEAVY_BAG_UNITS,
    seed,
    fixed,
    limits: {
      height: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured height of the apparatus." },
      diameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured diameter of the apparatus." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of the apparatus." },
    },
  }, { id, location });
}

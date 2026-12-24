import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { authoredLimits } from "../authored-measures/authoredLimits";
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
  const { height, diameter, mass, chain } = params;
  return declareHeavyBag({
    family: "heavyBag",
    units: HEAVY_BAG_UNITS,
    seed,
    fixed: {
      height, diameter, mass,
      chain: chain?.length, chainDiameter: chain?.diameter, chainMass: chain?.mass,
    },
    limits: authoredLimits<AutoMovieArchetypeHeavyBag.Dimension>(HEAVY_BAG_UNITS, {
      height: "The bag has a height.",
      diameter: "The bag is round.",
      mass: "The bag is weighed with its chain.",
      ...(chain === undefined
        ? {}
        : {
            chain: "The hook stands above the bag.",
            chainDiameter: "A strand is a round line.",
            chainMass: "The chain is weighed.",
          }),
    }),
  }, params);
}

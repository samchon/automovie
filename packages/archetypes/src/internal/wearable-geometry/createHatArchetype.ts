import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { createBaseballCap } from "../hat-style/createBaseballCap";
import { createBeanie } from "../hat-style/createBeanie";
import { createBrimHat } from "../hat-style/createBrimHat";

/**
 * A hat standing on its round brim or rim, the crown toward `+Y`. A style that
 * no hat has is reported by the draw, which lists those there are.
 */
export function createHatArchetype(
  params: AutoMovieArchetypeHat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHat.Affordance,
  AutoMovieArchetypeHat.Dimension
> {
  switch (params.style) {
    case "baseballCap":
      return createBaseballCap(params, seed);
    case "beanie":
      return createBeanie(params, seed);
    case "brimHat":
    default:
      return createBrimHat(params, seed);
  }
}

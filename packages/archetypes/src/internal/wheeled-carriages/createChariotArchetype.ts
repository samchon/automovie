import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeChariot } from "../../models/vehicles/land/AutoMovieArchetypeChariot";
import { quantity } from "../authored-measures/quantity";
import { declareCart } from "./declareCart";
import { declareCartPlatform } from "./declareCartPlatform";
import { declareCartPole } from "./declareCartPole";
import { designCart } from "./designCart";
import { fitCartPole } from "./fitCartPole";
import { rollCartOnOneAxle } from "./rollCartOnOneAxle";

/**
 * Two-wheeled standing chariot: a platform within a siding, and a pole that rises
 * from the axle to the yoke on the animals' withers.
 */
export function createChariotArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const { constraints, ...fit } = fitCartPole(params);
  return declareCart(
    designCart(
      "chariot",
      {
        ...rollCartOnOneAxle(
          declareCartPlatform("axle"),
          [declareCartPole(quantity("tongueHeight"))],
          { track: 1 },
          params.spokes ?? 6,
          constraints,
        ),
        ...fit,
      },
      params,
    ),
    params,
    seed,
  );
}

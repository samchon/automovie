import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeChariot } from "../../models/vehicles/land/AutoMovieArchetypeChariot";
import { quantity } from "../authored-measures/quantity";
import { declareCart } from "./declareCart";
import { declareCartPlatform } from "./declareCartPlatform";
import { declareCartPole } from "./declareCartPole";
import { designCart } from "./designCart";
import { rollCartOnOneAxle } from "./rollCartOnOneAxle";

/**
 * Two-wheeled standing chariot: a platform within a siding, and a pole that rises
 * from the axle to the yoke on the horses' withers.
 */
export function createChariotArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    designCart(
      "chariot",
      rollCartOnOneAxle(
        declareCartPlatform("axle"),
        [declareCartPole(quantity("withersHeight"))],
        { track: 1 },
        params.spokes ?? 6,
      ),
      params,
    ),
    params,
    seed,
  );
}

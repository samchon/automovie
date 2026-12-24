import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeWagon } from "../../models/vehicles/land/AutoMovieArchetypeWagon";
import { declareCart } from "./declareCart";
import { declareCartBed } from "./declareCartBed";
import { designCart } from "./designCart";
import { rollCartOnTwoAxles } from "./rollCartOnTwoAxles";

/**
 * Four-wheeled wagon: an open bed over the middle of its wheelbase, on iron tyres.
 */
export function createWagonArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWagon.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    designCart(
      "wagon",
      rollCartOnTwoAxles(
        declareCartBed({ wheelbase: 0.5 }),
        [params.spokes ?? 12, params.spokes ?? 14],
        "steel",
      ),
      params,
    ),
    params,
    seed,
  );
}

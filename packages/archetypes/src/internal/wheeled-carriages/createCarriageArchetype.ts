import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCarriage } from "../../models/vehicles/land/AutoMovieArchetypeCarriage";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { declareCart } from "./declareCart";
import { declareCartCabin } from "./declareCartCabin";
import { designCart } from "./designCart";

/** Enclosed passenger carriage. */
export function createCarriageArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCarriage.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    designCart("carriage", declareCartCabin(params.spokes ?? 12), params),
    params,
    seed,
  );
}

import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";

/** A Carriage built on the drawn carriage template. */
export function declareCarriagePart(params: Omit<AutoMovieArchetypeCart.IPartParams, "kind">): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "carriage" });
}
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";

/** A Chariot built on the drawn carriage template. */
export function declareChariotPart(params: Omit<AutoMovieArchetypeCart.IPartParams, "kind">): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "chariot" });
}
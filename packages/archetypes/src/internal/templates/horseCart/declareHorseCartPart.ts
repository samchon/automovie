import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";

/** A HorseCart built on the drawn carriage template. */
export function declareHorseCartPart(params: Omit<AutoMovieArchetypeCart.IPartParams, "kind">): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "cart" });
}
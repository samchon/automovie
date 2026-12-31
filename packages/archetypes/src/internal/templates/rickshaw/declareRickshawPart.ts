import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";

/** A Rickshaw built on the drawn carriage template. */
export function declareRickshawPart(params: Omit<AutoMovieArchetypeCart.IPartParams, "kind">): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "rickshaw" });
}
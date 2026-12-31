import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";

/** A Limber built on the drawn carriage template. */
export function declareLimberPart(params: Omit<AutoMovieArchetypeCart.IPartParams, "kind">): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "limber" });
}
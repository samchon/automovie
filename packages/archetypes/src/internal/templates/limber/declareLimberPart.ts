import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import type { ILimberPartInput } from "./ILimberPartInput";

export function declareLimberPart(params: ILimberPartInput = {}): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "limber" });
}

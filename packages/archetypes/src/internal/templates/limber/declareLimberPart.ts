import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import { declareCartPart } from "../transport/part-templates/land/declareCartPart";

export type ILimberPartInput = Omit<AutoMovieArchetypeCart.IUnlistedPartParams, "kind">;

export function declareLimberPart(params: ILimberPartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "limber" });
}

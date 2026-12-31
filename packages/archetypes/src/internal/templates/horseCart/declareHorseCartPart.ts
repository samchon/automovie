import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import { declareCartPart } from "../transport/part-templates/land/declareCartPart";

export type IHorseCartPartInput = Omit<AutoMovieArchetypeCart.IHorseCartPartParams, "kind">;

export function declareHorseCartPart(params: IHorseCartPartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "cart" });
}

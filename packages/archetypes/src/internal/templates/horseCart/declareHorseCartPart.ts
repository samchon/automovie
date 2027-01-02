import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import type { IHorseCartPartInput } from "./IHorseCartPartInput";

export function declareHorseCartPart(params: IHorseCartPartInput = {}): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "cart" });
}

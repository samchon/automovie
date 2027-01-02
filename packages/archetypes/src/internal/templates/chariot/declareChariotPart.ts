import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import type { IChariotPartInput } from "./IChariotPartInput";

export function declareChariotPart(params: IChariotPartInput = {}): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "chariot" });
}

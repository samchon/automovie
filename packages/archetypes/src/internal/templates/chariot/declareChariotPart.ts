import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import { declareCartPart } from "../transport/part-templates/land/declareCartPart";

export type IChariotPartInput = Omit<AutoMovieArchetypeCart.IChariotPartParams, "kind">;

export function declareChariotPart(params: IChariotPartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "chariot" });
}

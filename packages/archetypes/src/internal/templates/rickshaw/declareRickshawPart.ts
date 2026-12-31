import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import { declareCartPart } from "../transport/part-templates/land/declareCartPart";

export type IRickshawPartInput = Omit<AutoMovieArchetypeCart.IRickshawPartParams, "kind">;

export function declareRickshawPart(params: IRickshawPartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "rickshaw" });
}

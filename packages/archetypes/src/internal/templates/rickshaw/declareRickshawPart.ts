import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import type { IRickshawPartInput } from "./IRickshawPartInput";

export function declareRickshawPart(params: IRickshawPartInput = {}): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "rickshaw" });
}

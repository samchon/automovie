import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import type { ICarriagePartInput } from "./ICarriagePartInput";

export function declareCarriagePart(params: ICarriagePartInput = {}): IAutoMoviePartAssembly {
  return AutoMovieArchetypeCart.part({ ...params, kind: "carriage" });
}

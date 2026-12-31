import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../../templates/vehicles/AutoMovieArchetypeCart";
import { declareCartPart } from "../transport/part-templates/land/declareCartPart";

export type ICarriagePartInput = Omit<AutoMovieArchetypeCart.ICarriagePartParams, "kind">;

export function declareCarriagePart(params: ICarriagePartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "carriage" });
}

import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCartPart } from "../transport/part-templates/land/declareCartPart";
import type { ICarriagePartInput } from "./ICarriagePartInput";

export function declareCarriagePart(params: ICarriagePartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "carriage" });
}

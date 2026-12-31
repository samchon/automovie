import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCartPart } from "../transport/part-templates/land/declareCartPart";
import type { IHorseCartPartInput } from "./IHorseCartPartInput";

export function declareHorseCartPart(params: IHorseCartPartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "cart" });
}

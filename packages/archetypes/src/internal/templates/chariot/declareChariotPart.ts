import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCartPart } from "../transport/part-templates/land/declareCartPart";
import type { IChariotPartInput } from "./IChariotPartInput";

export function declareChariotPart(params: IChariotPartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "chariot" });
}

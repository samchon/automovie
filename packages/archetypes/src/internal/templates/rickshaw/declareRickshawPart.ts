import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCartPart } from "../transport/part-templates/land/declareCartPart";
import type { IRickshawPartInput } from "./IRickshawPartInput";

export function declareRickshawPart(params: IRickshawPartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "rickshaw" });
}

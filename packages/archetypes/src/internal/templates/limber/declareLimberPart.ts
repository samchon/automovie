import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCartPart } from "../transport/part-templates/land/declareCartPart";
import type { ILimberPartInput } from "./ILimberPartInput";

export function declareLimberPart(params: ILimberPartInput = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "limber" });
}

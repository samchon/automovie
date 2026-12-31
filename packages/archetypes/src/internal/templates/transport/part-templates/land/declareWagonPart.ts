import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWagon } from "../../../../../templates/vehicles/AutoMovieArchetypeWagon";
import { declareCartPart } from "./declareCartPart";

export function declareWagonPart(params: AutoMovieArchetypeWagon.IPartParams = {}): IAutoMoviePartAssembly {
  return declareCartPart({ ...params, kind: "wagon" });
}

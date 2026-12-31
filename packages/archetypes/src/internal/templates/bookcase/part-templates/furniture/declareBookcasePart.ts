import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBookcase } from "../../../../../templates/furniture/AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeStorage } from "../../../../../templates/furniture/AutoMovieArchetypeStorage";

/** Declare an open bookcase on a plinth by delegating to the shared storage template. */
export function declareBookcasePart(
  params: AutoMovieArchetypeBookcase.IPartParams = {},
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeStorage.part({ ...params, kind: "bookcase" });
}

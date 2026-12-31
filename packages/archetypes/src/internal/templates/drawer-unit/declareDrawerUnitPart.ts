import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDrawerUnit } from "../../../templates/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeStorage } from "../../../templates/furniture/AutoMovieArchetypeStorage";

/** Declare a chest of drawers or filing cabinet by delegating to the shared storage template. */
export function declareDrawerUnitPart(
  params: AutoMovieArchetypeDrawerUnit.IPartParams = {},
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeStorage.part({
    ...params,
    kind: params.kind ?? "chest",
  });
}

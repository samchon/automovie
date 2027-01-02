import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeLugWrench } from "../../../../../templates/vehicles/AutoMovieArchetypeLugWrench";
import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";

/** Compose the service wrench through its public template. */
export function declareWheelServiceWrenchPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeLugWrench.part(params);
}

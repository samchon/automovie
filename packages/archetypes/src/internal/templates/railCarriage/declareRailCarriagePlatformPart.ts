import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRailPlatform } from "../../../templates/vehicles/AutoMovieArchetypeRailPlatform";

/** Delegate the platform beside a rail carriage to the public rail platform template. */
export function declareRailCarriagePlatformPart(
  params: AutoMovieArchetypeRailPlatform.IPartParams = {},
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeRailPlatform.part(params);
}

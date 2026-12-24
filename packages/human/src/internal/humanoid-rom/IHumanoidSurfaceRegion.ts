import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";

export interface IHumanoidSurfaceRegion {
  /** The region. */
  region: AutoMovieHumanoidRegion;

  /** Its station and outward direction. */
  definition: IAutoMovieHumanSurfaceRegions.IDefinition;
}

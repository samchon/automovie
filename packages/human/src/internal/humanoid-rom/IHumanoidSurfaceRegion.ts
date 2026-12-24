import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";

export interface IHumanoidSurfaceRegion {
  /** The region. */
  region: string;

  /** Its station and outward direction. */
  definition: IAutoMovieHumanSurfaceRegions.IDefinition;
}

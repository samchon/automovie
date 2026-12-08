import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaceRegions,
} from "@automovie/interface";

export interface IHumanoidSurfaceRegion {
  /** The region. */
  region: AutoMovieHumanoidRegion;

  /** Its station and outward direction. */
  definition: IAutoMovieHumanoidSurfaceRegions.IDefinition;
}

import type {
  AutoMovieHumanoidRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A borne region and the surface it bears on.
 */
export interface IBearingContact {
  role: string;
  region: AutoMovieHumanoidRegion;
  on: AutoMovieHumanoidRegion;
  // Where the support is, when not at the placed borne region.
  point?: IAutoMovieVector3;
}

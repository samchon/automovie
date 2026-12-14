import type { IAutoMoviePose } from "@automovie/interface";

/**
 * One admitted root's oriented pose, with its distance from the seed.
 */
export interface IOriented {
  pose: IAutoMoviePose;
  swivel: number;
  distance: number;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Operation-owned world sphere; centre never aliases borrowed hull metadata.
 */
export interface IHumanColliderDistanceWorldBall {
  centre: IAutoMovieVector3;
  radius: number;
}

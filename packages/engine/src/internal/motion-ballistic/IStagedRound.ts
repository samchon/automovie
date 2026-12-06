import type { IAutoMovieVector3, IAutoMovieProjectileFirstContact } from "@automovie/interface";

export interface IStagedRound {
  readonly centre: IAutoMovieVector3;
  readonly radius: number;
  readonly collider: IAutoMovieProjectileFirstContact.ICollider;
}

import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IStagedRound {
  readonly centre: IAutoMovieVector3;
  readonly radius: number;
  readonly collider: IAutoMovieProjectileFirstContact.ICollider;
}

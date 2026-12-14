import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

import type { IProjectileContactRound } from "./IProjectileContactRound";

export interface IFirstProjectileContactRoundCollider {
  readonly collider: IAutoMovieProjectileFirstContact.ICollider;
  readonly round: IProjectileContactRound;
}

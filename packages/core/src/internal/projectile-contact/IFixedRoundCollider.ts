import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

import type { IProjectileContactRound } from "./IProjectileContactRound";

export interface IFixedRoundCollider {
  readonly geometry: IProjectileContactRound;
  readonly distance: IAutoMovieProjectileFirstContact.ICollider["distance"];
  readonly nearest: IAutoMovieProjectileFirstContact.ICollider["nearest"];
}

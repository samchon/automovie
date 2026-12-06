import type { IAutoMovieProjectile } from "@automovie/interface";

import type { IStagedRound } from "./IStagedRound";

export interface ISceneFlightData {
  readonly projectile: IAutoMovieProjectile;
  readonly radius: number;
  readonly duration: number;
  readonly colliders: ReadonlyMap<string, IStagedRound>;
}

import type { IAutoMovieProjectile } from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

export interface ISceneHitData {
  readonly flight: AutoMovieEngineMotionBallistic.ISceneFlight;
  readonly projectile: IAutoMovieProjectile;
  readonly duration: number;
}

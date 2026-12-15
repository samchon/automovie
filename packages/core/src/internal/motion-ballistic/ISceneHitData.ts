import type { IAutoMovieProjectile } from "@automovie/interface";

import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";

export interface ISceneHitData {
  readonly flight: AutoMovieCoreMotionBallistic.ISceneFlight;
  readonly projectile: IAutoMovieProjectile;
  readonly duration: number;
}

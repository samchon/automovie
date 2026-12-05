import type { IAutoMovieProjectileContinue, IAutoMovieProjectileState } from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

export const sceneRebounds: WeakMap<
  AutoMovieEngineMotionBallistic.ISceneRebound | IAutoMovieProjectileContinue.ISegment,
  (t: number) => IAutoMovieProjectileState
> = new WeakMap();

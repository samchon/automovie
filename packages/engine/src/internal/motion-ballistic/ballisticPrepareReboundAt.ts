import type { IAutoMovieProjectileContinue, IAutoMovieProjectileState } from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import { SCENE_REBOUND } from "./SCENE_REBOUND";

/**
 * Read a bound continuation on the film clock, holding its endpoint outside
 * the owned span.
 */
export function ballisticPrepareReboundAt(
  segment: AutoMovieEngineMotionBallistic.ISceneRebound | IAutoMovieProjectileContinue.ISegment,
): (t: number) => IAutoMovieProjectileState {
  const read: ((t: number) => IAutoMovieProjectileState) | undefined = (
    segment as Partial<AutoMovieEngineMotionBallistic.ISceneRebound>
  )[SCENE_REBOUND];
  if (read === undefined)
    throw new TypeError(
      "Ball rebound sampling requires a scene-bound continuation.",
    );
  return read;
}

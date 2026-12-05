import type { IAutoMovieProjectileContinue, IAutoMovieProjectileState } from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import { sceneRebounds } from "./sceneRebounds";

/**
 * Read a bound continuation on the film clock, holding its endpoint outside
 * the owned span.
 */
export function ballisticPrepareReboundAt(
  segment: AutoMovieEngineMotionBallistic.ISceneRebound | IAutoMovieProjectileContinue.ISegment,
): (t: number) => IAutoMovieProjectileState {
  const read: ((t: number) => IAutoMovieProjectileState) | undefined =
    sceneRebounds.get(segment);
  if (read === undefined)
    throw new TypeError(
      "Ball rebound sampling requires a scene-bound continuation.",
    );
  return read;
}

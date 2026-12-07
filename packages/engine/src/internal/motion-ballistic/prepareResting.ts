import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

/**
 * A resting slide's state by the seconds since its start.
 */
export function prepareResting(
  p: IAutoMovieVector3,
  v: IAutoMovieVector3,
): (t: number) => AutoMovieEngineMotionBallistic.IState {
  return (t: number): AutoMovieEngineMotionBallistic.IState => ({
    position: AutoMovieEngineVector3.addScaled(p, v, t),
    velocity: AutoMovieEngineVector3.copy(v),
  });
}

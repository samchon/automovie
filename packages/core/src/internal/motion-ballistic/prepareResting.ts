import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionBallistic } from "../../motion/AutoMovieCoreMotionBallistic";

/**
 * A resting slide's state by the seconds since its start.
 */
export function prepareResting(
  p: IAutoMovieVector3,
  v: IAutoMovieVector3,
): (t: number) => AutoMovieCoreMotionBallistic.IState {
  return (t: number): AutoMovieCoreMotionBallistic.IState => ({
    position: AutoMovieCoreVector3.addScaled(p, v, t),
    velocity: AutoMovieCoreVector3.copy(v),
  });
}

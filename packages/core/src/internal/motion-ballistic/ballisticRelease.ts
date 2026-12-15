import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";

/**
 * A held ball's state at release: its centre is the holder's point plus the
 * held offset, and its velocity the holder's velocity plus its angular
 * velocity crossed with that offset, `v + w x r`, a point of the holder's
 * rigid frame (the rigid-body velocity field).
 */
export function ballisticRelease(
  holder: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  angular: IAutoMovieVector3,
  offset: IAutoMovieVector3,
): AutoMovieCoreMotionBallistic.IState {
  return {
    position: AutoMovieCoreVector3.add(holder, offset),
    velocity: AutoMovieCoreVector3.add(
      velocity,
      AutoMovieCoreVector3.cross(angular, offset),
    ),
  };
}

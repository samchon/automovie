import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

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
): AutoMovieEngineMotionBallistic.IState {
  return {
    position: AutoMovieEngineVector3.add(holder, offset),
    velocity: AutoMovieEngineVector3.add(
      velocity,
      AutoMovieEngineVector3.cross(angular, offset),
    ),
  };
}

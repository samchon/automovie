import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionBallistic,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFractureCapture } from "./IFractureCapture";

/** Prepare the rigid reference point at its authored release rate. */
export function prepareFractureLeg(
  { frame, scope }: IFractureCapture,
  velocity: IAutoMovieVector3,
): ReturnType<typeof AutoMovieEngineMotionBallistic.prepareFlight> {
  return AutoMovieEngineMotionBallistic.prepareFlight({
    projectile: {
      origin: frame.position,
      velocity,
      gravity: AutoMovieEngineGravity.DOWN,
      attitude: { kind: "fixed", rotation: frame.rotation },
    },
    radius: 0,
    scope,
  });
}

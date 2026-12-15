import {
  AutoMovieCoreGravity,
  AutoMovieCoreMotionBallistic,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFractureCapture } from "./IFractureCapture";

/** Prepare the rigid reference point at its authored release rate. */
export function prepareFractureLeg(
  { frame, scope }: IFractureCapture,
  velocity: IAutoMovieVector3,
): ReturnType<typeof AutoMovieCoreMotionBallistic.prepareFlight> {
  return AutoMovieCoreMotionBallistic.prepareFlight({
    projectile: {
      origin: frame.position,
      velocity,
      gravity: AutoMovieCoreGravity.down(),
      attitude: { kind: "fixed", rotation: frame.rotation },
    },
    radius: 0,
    scope,
  });
}

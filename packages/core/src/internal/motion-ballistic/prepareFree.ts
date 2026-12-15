import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";
import { AutoMovieCoreAir } from "../../physics/dynamics/AutoMovieCoreAir";

/**
 * A free flight on the air kernel's constant-gravity trajectory.
 */
export function prepareFree(
  p: IAutoMovieVector3,
  v: IAutoMovieVector3,
  g: IAutoMovieVector3,
): (t: number) => AutoMovieCoreMotionBallistic.IState {
  return AutoMovieCoreAir.prepareProjectile({
    origin: p,
    velocity: v,
    gravity: g,
  });
}

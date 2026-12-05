import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineAir } from "../../physics/AutoMovieEngineAir";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

/**
 * A free flight on the air kernel's constant-gravity trajectory.
 */
export function prepareFree(
  p: IAutoMovieVector3,
  v: IAutoMovieVector3,
  g: IAutoMovieVector3,
): (t: number) => AutoMovieEngineMotionBallistic.IState {
  return AutoMovieEngineAir.prepareProjectile({
    origin: p,
    velocity: v,
    gravity: g,
  });
}

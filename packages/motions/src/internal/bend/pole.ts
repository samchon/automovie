import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArm } from "./IArm";

/**
 * The elbow hung straight down and forward of its shoulder by a forward
 * hang: the pole its arm bends toward.
 */
export function pole(arm: IArm, forward: number): IAutoMovieVector3 {
  return {
    x: arm.shoulder.x,
    y:
      arm.shoulder.y -
      Math.sqrt(Math.max(0, arm.upper * arm.upper - forward * forward)),
    z: arm.shoulder.z + forward,
  };
}

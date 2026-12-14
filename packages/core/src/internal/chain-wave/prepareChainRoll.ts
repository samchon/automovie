import type { IAutoMovieQuaternion } from "@automovie/interface";

import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";

/** Bind the optional station twist to the link's local forward axis. */
export function prepareChainRoll(
  twist: (distance: number) => number,
): (distance: number) => IAutoMovieQuaternion {
  const turn: (degrees: number) => IAutoMovieQuaternion = prepareAxisAngle({
    x: 0,
    y: 0,
    z: 1,
  });
  return (distance: number): IAutoMovieQuaternion => turn(twist(distance));
}

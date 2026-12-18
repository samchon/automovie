import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWarpCarry } from "./IWarpCarry";

/** Carry a world point with the body: turned about the root, then shifted. */
export function carryWarpPoint(
  { root, turn, shift }: IWarpCarry,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.add(
      root.position,
      AutoMovieCoreQuaternion.rotateVector(
        turn,
        AutoMovieCoreVector3.subtract(point, root.position),
      ),
    ),
    shift,
  );
}

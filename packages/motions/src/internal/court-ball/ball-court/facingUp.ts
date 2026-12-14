import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "../../reference-frames/IDENTITY";
import { DOWNWARD } from "./DOWNWARD";

/**
 * The turn that lays a palm's outward +Y along a unit facing.
 */
export function facingUp(facing: IAutoMovieVector3): IAutoMovieQuaternion {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(up, facing);
  const sine: number = AutoMovieCoreVector3.length(axis);
  const cosine: number = AutoMovieCoreVector3.dot(up, facing);
  if (sine < 1e-9)
    return cosine > 0
      ? IDENTITY
      : DOWNWARD;
  return AutoMovieCoreQuaternion.prepareAxisAngle(
    AutoMovieCoreVector3.scale(axis, 1 / sine),
  )((Math.atan2(sine, cosine) * 180) / Math.PI);
}

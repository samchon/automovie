import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FIT_TARGETS_ZERO } from "./HUMAN_FIT_TARGETS_ZERO";

/**
 * Rotation vector taking current to goal, in the shared frame's radians.
 */
export function prepareHumanFitTargetsTurn(
  goal: IAutoMovieQuaternion,
): (current: IAutoMovieQuaternion) => IAutoMovieVector3 {
  return (current: IAutoMovieQuaternion): IAutoMovieVector3 => {
    const q: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      goal,
      AutoMovieCoreQuaternion.inverse(current),
    );
    const sign: number = q.w < 0 ? -1 : 1;
    const v: IAutoMovieVector3 = {
      x: q.x * sign,
      y: q.y * sign,
      z: q.z * sign,
    };
    const sine: number = AutoMovieCoreVector3.length(v);
    return sine < 1e-12
      ? { ...HUMAN_FIT_TARGETS_ZERO }
      : AutoMovieCoreVector3.scale(
          v,
          (2 * Math.atan2(sine, Math.abs(q.w))) / sine,
        );
  };
}

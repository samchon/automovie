import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFitTargetsAcross } from "./humanFitTargetsAcross";

/**
 * Least turn from the desired normal to the effector normal, radians.
 */
export function prepareHumanFitTargetsTilt(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
): (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = target.normal!.local;
  const w: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    target.normal!.world,
  );
  const across: IAutoMovieVector3 = humanFitTargetsAcross(w)[0];
  return (rotation: IAutoMovieQuaternion): IAutoMovieVector3 => {
    const n: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(rotation, local),
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(w, n);
    const sine: number = AutoMovieCoreVector3.length(axis);
    const angle: number = Math.atan2(sine, AutoMovieCoreVector3.dot(w, n));
    return sine < 1e-12
      ? AutoMovieCoreVector3.scale(across, angle)
      : AutoMovieCoreVector3.scale(axis, angle / sine);
  };
}

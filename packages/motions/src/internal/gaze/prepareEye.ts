import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEyeAim } from "./IEyeAim";

/**
 * An eye's aim on a point within its range, in its head's frame.
 */
export function prepareEye(
  index: number,
  range: IAutoMovieJointConstraint,
): (
  bones: IAutoMovieResolvedBones,
  headRotation: IAutoMovieQuaternion,
  point: IAutoMovieVector3,
  turn: number,
) => IEyeAim {
  return (
    bones: IAutoMovieResolvedBones,
    headRotation: IAutoMovieQuaternion,
    point: IAutoMovieVector3,
    turn: number,
  ): IEyeAim => {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        headRotation,
        AutoMovieEngineVector3.subtract(point, bones[index]!.worldPosition),
      ),
    );
    // A target behind the eye is sought on the side the gaze turns to,
    // so one crossing straight behind does not swing the eye between its
    // limits.
    const seen: number = (Math.atan2(d.x, d.z) * 180) / Math.PI;
    const toward: number =
      Math.abs(seen) > 90 && seen * turn < 0
        ? seen - 360 * Math.sign(seen)
        : seen;
    return {
      yaw: Math.max(range.twist!.min, Math.min(range.twist!.max, toward)),
      pitch: Math.max(
        range.flexion!.min,
        Math.min(
          range.flexion!.max,
          (Math.asin(Math.max(-1, Math.min(1, -d.y))) * 180) / Math.PI,
        ),
      ),
    };
  };
}

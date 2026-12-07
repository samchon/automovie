import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type {
  HumanHandShape,
} from "../../hand-kinematics/presets/HumanHandShape";
import { ZERO_TUPLE } from "../../reference-frames/ZERO_TUPLE";

/**
 * Blend the hand's joints toward a shape by a weight.
 */
export function prepareBlendJoints(
  shape: ReturnType<typeof HumanHandShape>,
): (
  posture: IAutoMovieMotionHumanPosture,
  weight: number,
) => IAutoMovieMotionHumanPosture["joints"] {
  const targets = (
    Object.keys(shape) as (keyof IAutoMovieMotionHumanPosture["joints"])[]
  ).flatMap((bone) => {
    const angles = shape[bone];
    return angles === undefined ? [] : [{ bone, angles }];
  });
  return (
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, angles } of targets) {
      const from: readonly [number, number, number] =
        posture.joints[bone] ?? ZERO_TUPLE;
      joints[bone] = [
        from[0] + (angles[0] - from[0]) * weight,
        from[1] + (angles[1] - from[1]) * weight,
        from[2] + (angles[2] - from[2]) * weight,
      ];
    }
    return joints;
  };
}

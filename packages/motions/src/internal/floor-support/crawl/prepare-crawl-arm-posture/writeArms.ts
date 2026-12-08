import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IArmJoint } from "./IArmJoint";
import type { IDigits } from "./IDigits";

/**
 * Fixed clinical pairs use their numerical owner; changing pairs share one
 * synchronous metadata pass.
 */
export function writeArms(
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  arms: Record<AutoMovieHumanSide, IArmJoint[]>,
  digits: Record<AutoMovieHumanSide, IDigits>,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
  };
  // Both arms' goals are removed: the joints carry them.
  const { leftArm: _leftArm, rightArm: _rightArm, ...limbs } = posture.limbs;
  for (const side of ["left", "right"] as const) {
    for (const joint of arms[side]) joints[joint.bone] = joint.read(ratio);
    if (digits[side].blend !== undefined)
      Object.assign(joints, digits[side].blend(ratio));
    else {
      // A digit the held angles leave out starts from the posture's own.
      const shown: IAutoMovieMotionHumanPosture["joints"] = {};
      const missing: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const digit of digits[side].list) {
        const start: readonly [number, number, number] | undefined =
          digit.fixed ?? posture.joints[digit.bone];
        const from: readonly [number, number, number] = start ?? [0, 0, 0];
        const out = start === undefined ? missing : shown;
        out[digit.bone] = [
          from[0] + (digit.to[0] - from[0]) * ratio,
          from[1] + (digit.to[1] - from[1]) * ratio,
          from[2] + (digit.to[2] - from[2]) * ratio,
        ];
      }
      Object.assign(joints, shown, missing);
    }
  }
  return { ...posture, joints, limbs };
}

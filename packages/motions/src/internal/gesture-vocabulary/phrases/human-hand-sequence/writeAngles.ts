import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../../../reference-frames/ZERO";
import type { Angles } from "./Angles";
import type { IDigit } from "./IDigit";

/** Replace the digits' joints of a pose by the given angles. */
export function writeAngles(
  pose: IAutoMoviePose,
  digits: readonly IDigit[],
  angles: Angles,
): IAutoMoviePose {
  const authored: (IAutoMovieJointPose | undefined)[] = [];
  for (const digit of digits)
    for (const bone of digit.bones) {
      const slot: number = AutoMovieCoreBoneIndex[bone];
      const at: IAutoMovieVector3 = angles[slot] ?? ZERO;
      authored[slot] = { bone, flexion: at.x, abduction: at.y, twist: at.z };
    }
  return {
    ...pose,
    joints: [
      ...pose.joints.filter(
        (joint: IAutoMovieJointPose): boolean =>
          authored[AutoMovieCoreBoneIndex[joint.bone]] === undefined,
      ),
      ...authored.filter(
        (
          joint: IAutoMovieJointPose | undefined,
        ): joint is IAutoMovieJointPose =>
          joint !== undefined,
      ),
    ],
  };
}

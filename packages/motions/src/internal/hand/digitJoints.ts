import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * One digit's joints in a hand shape.
 *
 * @param goal The digit.
 * @param shown The hand shape's joints.
 * @returns The joints of the shape's bones that belong to the digit.
 */
export function digitJoints(
  goal: AutoMovieHumanDigit,
  shown: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of Object.keys(shown) as AutoMovieHumanoidBone[])
    if (bone.startsWith(goal)) joints[bone] = shown[bone]!;
  return joints;
}

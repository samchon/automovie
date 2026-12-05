import type { AutoMovieHumanDigit, IAutoMovieMotionHumanPosture, AutoMovieHumanoidBone } from "@automovie/interface";

/* One digit's angles in a hand shape. */
export function digitAngles(
  goal: AutoMovieHumanDigit,
  shown: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of Object.keys(shown) as AutoMovieHumanoidBone[])
    if (bone.startsWith(goal)) joints[bone] = shown[bone]!;
  return joints;
}

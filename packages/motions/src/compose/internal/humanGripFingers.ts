import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanGripBones } from "./humanGripBones";

/*
 * A hand's current digit angles in a pose.
 * Parameter side: The hand.
 * Returns: The reader of the clinical degrees of every digit bone a pose sets.
 */
export function prepareHumanGripFingers(
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => IAutoMovieMotionHumanPosture["joints"] {
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const digits: string[] = (
    ["Index", "Middle", "Ring", "Little", "Thumb"] as const
  ).flatMap((d: IAutoMovieMotionHumanGrip.Digit): string[] => bonesOf(d));
  return (pose: IAutoMoviePose): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const j of pose.joints)
      if (digits.includes(j.bone))
        out[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    return out;
  };
}

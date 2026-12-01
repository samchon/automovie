import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanGripBones } from "./humanGripBones";

/*
 * A hand's current digit angles in a pose.
 * Parameter pose: The pose.
 * Parameter side: The hand.
 * Returns: Clinical degrees of every digit bone the pose sets.
 */
export function humanGripFingers(
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture["joints"] {
  const out: IAutoMovieMotionHumanPosture["joints"] = {};
  const digits: Set<string> = new Set(
    (["Index", "Middle", "Ring", "Little", "Thumb"] as const).flatMap(
      (d: IAutoMovieMotionHumanGrip.Digit): string[] => humanGripBones(side, d),
    ),
  );
  for (const j of pose.joints)
    if (digits.has(j.bone))
      out[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
  return out;
}

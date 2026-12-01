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
  const digits: string[] = Array.from((["Index", "Middle", "Ring", "Little", "Thumb"] as const).flatMap(
      (d: IAutoMovieMotionHumanGrip.Digit): string[] => humanGripBones(side, d),
    )).filter(
(item: string, index: number, list: readonly string[]): boolean => list.indexOf(item) === index,
);
  for (const j of pose.joints)
    if (digits.includes(j.bone))
      out[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
  return out;
}

import type { IAutoMovieJointPose, IAutoMovieRestFrame } from "@automovie/interface";
import { prepareClinicalAxis } from "../hinged-arm-fit/prepareClinicalAxis";
import type { IKept } from "./IKept";
import { prepareKept } from "./prepareKept";

/**
 * A reader of whether the clamp left the asked reading as it is on every axis,
 * to the coordinate sweep's own 1e-9 degrees. A null coordinate reads as its
 * axis's clinical zero.
 */
export function prepareClampKeepsJointReading(
  frame: IAutoMovieRestFrame | undefined,
): (shown: IAutoMovieJointPose, raw: IAutoMovieJointPose) => boolean {
  const flexion: IKept = prepareKept(prepareClinicalAxis(frame, "flexion"));
  const abduction: IKept = prepareKept(prepareClinicalAxis(frame, "abduction"));
  const twist: IKept = prepareKept(prepareClinicalAxis(frame, "twist"));
  return (shown: IAutoMovieJointPose, raw: IAutoMovieJointPose): boolean =>
    flexion(shown, raw) && abduction(shown, raw) && twist(shown, raw);
}

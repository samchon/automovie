import type {
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { prepareClinicalAxis } from "../hinged-arm-fit/prepareClinicalAxis";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";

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

/**
 * Whether one coordinate is left as it was asked.
 */
interface IKept {
  (shown: IAutoMovieJointPose, raw: IAutoMovieJointPose): boolean;
}

function prepareKept({ read, zero }: IPrepareClinicalAxisClinicalAxis): IKept {
  return (shown: IAutoMovieJointPose, raw: IAutoMovieJointPose): boolean =>
    !(Math.abs((read(shown) ?? zero) - (read(raw) ?? zero)) > 1e-9);
}

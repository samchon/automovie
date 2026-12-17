import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IKept } from "./IKept";

export function prepareKept(
  { read, zero }: IPrepareClinicalAxisClinicalAxis,
): IKept {
  return (shown: IAutoMovieJointPose, raw: IAutoMovieJointPose): boolean =>
    Math.abs((read(shown) ?? zero) - (read(raw) ?? zero)) <= 1e-9;
}

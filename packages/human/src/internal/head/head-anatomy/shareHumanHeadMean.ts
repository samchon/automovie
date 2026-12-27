import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_HEAD_ANATOMY_FACE } from "./HUMAN_HEAD_ANATOMY_FACE";

/** One measure of the head over another in the mean adult of a sex. */
export function shareHumanHeadMean(
  sex: IAutoMovieHumanBodyMeasures["sex"],
  part: keyof typeof HUMAN_HEAD_ANATOMY_FACE,
  whole: keyof typeof HUMAN_HEAD_ANATOMY_FACE,
): number {
  const own: 0 | 1 = sex === "female" ? 0 : 1;
  return HUMAN_HEAD_ANATOMY_FACE[part].mean[own] /
    HUMAN_HEAD_ANATOMY_FACE[whole].mean[own];
}

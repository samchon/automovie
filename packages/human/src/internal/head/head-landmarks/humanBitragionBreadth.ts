import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { HUMAN_HEAD_PROPORTIONS } from "../head-prior/HUMAN_HEAD_PROPORTIONS";

/** Distance between the two tragia, mm: the measured one, or the mean share that it has in the breadth of a head of this sex. */
export function humanBitragionBreadth(
  sex: IAutoMovieHumanBodyMeasures["sex"],
  head: Pick<IAutoMovieHumanHeadIdentity, "length" | "cephalicIndex" | "bitragionBreadth">,
): number {
  return head.bitragionBreadth ??
    HUMAN_HEAD_PROPORTIONS.bitragion[sex === "female" ? 0 : 1] * head.length * head.cephalicIndex / 100;
}

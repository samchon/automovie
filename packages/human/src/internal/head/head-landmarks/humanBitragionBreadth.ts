import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { shareHumanHeadMean } from "../head-anatomy/shareHumanHeadMean";

/** Distance between the two tragia, mm: the measured one, or the mean share that it has in the breadth of a head of this sex. */
export function humanBitragionBreadth(
  sex: IAutoMovieHumanBodyMeasures["sex"],
  head: Pick<IAutoMovieHumanHeadIdentity, "length" | "cephalicIndex" | "bitragionBreadth">,
): number {
  return head.bitragionBreadth ??
    shareHumanHeadMean(sex, "bitragionBreadth", "headBreadth") * head.length * head.cephalicIndex / 100;
}

import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { HUMAN_HEAD_PROPORTIONS } from "../head-prior/HUMAN_HEAD_PROPORTIONS";
import { humanBitragionBreadth } from "./humanBitragionBreadth";

/**
 * How far the nasion stands ahead of the tragion in the midplane, by the
 * person's distance between both and the breadth between the two tragia. A
 * measure they leave open takes the mean share of their sex.
 *
 * @param sex The person's sex.
 * @param head Resolved head measures, mm.
 * @param above Height of the nasion over the tragion, mm.
 * @returns The forward distance, mm.
 */
export function humanHeadNasionDepth(
  sex: IAutoMovieHumanBodyMeasures["sex"],
  head: Pick<IAutoMovieHumanHeadIdentity, "length" | "cephalicIndex" | "bitragionBreadth" | "tragionNasionDepth">,
  above: number,
): number {
  const own: 0 | 1 = sex === "female" ? 0 : 1;
  const half: number = humanBitragionBreadth(sex, head) / 2;
  const chord: number = head.tragionNasionDepth ?? HUMAN_HEAD_PROPORTIONS.tragionNasion[own] * head.length;
  const squared: number = (chord - half) * (chord + half) - above ** 2;
  if (half <= 0 || squared <= 0) throw new Error("Tragion measurements do not fit the head frame");
  return Math.sqrt(squared);
}

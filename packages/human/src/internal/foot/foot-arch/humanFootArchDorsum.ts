import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_FOOT_ARCH_ARCH_HEIGHT_INDEX } from "./HUMAN_FOOT_ARCH_ARCH_HEIGHT_INDEX";

/**
 * The dorsum's height at half the foot's length, standing.
 *
 * @param measures A person's resolved measures, for the ball-of-foot length.
 * @returns Height above the floor, mm.
 */
export function humanFootArchDorsum(
  measures: IAutoMovieHumanBodyMeasures,
): number {
  return HUMAN_FOOT_ARCH_ARCH_HEIGHT_INDEX * measures.ballOfFootLength;
}

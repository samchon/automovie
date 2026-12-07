import type { IAutoMovieHumanEar } from "@automovie/interface";

import { HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION } from "./HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION";

/**
 * The concha's depth inside the rim.
 *
 * @param ear The ear's measures.
 * @returns Depth from the rim inward, mm.
 *
 * @evidence contracts/common.md#principled-implementation Multiplies protrusion by the retained eight-ear depth ratio; this private rim-relative estimate is not Zhu's depth-to-concha-plane measurement.
 * @evidence contracts/common.md#clear-and-simple-design One scalar conversion exposes CONCHA_ON_PROTRUSION; the helper has no current production caller.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not relabel protrusion as concha depth or introduce a clinical-plane conversion or new fit.
 * @evidence contracts/common.md#meaningful-documentation States rim-relative depth, units, private sample and the distinct published concha-plane definition.
 * @evidence contracts/performance.md#efficient-algorithms One multiplication takes constant time and space.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar product coordinates no cross-request or effectful work.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one number and retains neither the ear nor any geometry or source pack.
 */
export function humanEarPlaceConcha(ear: IAutoMovieHumanEar): number {
  return HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION * ear.protrusion;
}

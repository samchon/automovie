import type { AutoMovieHumanNativeSiteReaches } from "../../../generation/AutoMovieHumanNativeSiteReaches";
import { humanNativeSiteReachesPositive } from "./humanNativeSiteReachesPositive";

/**
 * The reaches after a change of tissue: each is its bony part plus the tissue's ratio times the rest.
 *
 * @param reaches The reaches before, mm.
 * @param bone The bony part of each reach, mm, zero where no bony breadth is published and at most the reach.
 * @param ratio The tissue's ratio, 1 for none.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A caliper on a limb reads bone plus the tissue over it; a change of tissue leaves the bone. Premise: the bony part is measured from the same centre along the same direction.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One expression a direction.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A bony part that is negative or past its reach and a nonpositive ratio are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States what zero bone and a ratio of one mean.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanNativeSiteReachesTissue(reaches: AutoMovieHumanNativeSiteReaches.IReaches, bone: AutoMovieHumanNativeSiteReaches.IReaches, ratio: number): AutoMovieHumanNativeSiteReaches.IReaches {
  humanNativeSiteReachesPositive("the tissue's ratio", ratio);
  function one(name: keyof AutoMovieHumanNativeSiteReaches.IReaches): number {
    humanNativeSiteReachesPositive("the " + name + " reach", reaches[name]);
    if (bone[name] < 0 || bone[name] > reaches[name]) throw new Error("site reaches: the " + name + " reach's bony part must lie between zero and the reach");
    return bone[name] + ratio * (reaches[name] - bone[name]);
  }
  return {
    front: one("front"),
    back: one("back"),
    lateral: one("lateral"),
    medial: one("medial"),
  };
}

import type { AutoMovieHumanNativeSiteReaches } from "../../../generation/body/surface/AutoMovieHumanNativeSiteReaches";
import { humanNativeSiteReachesPositive } from "./humanNativeSiteReachesPositive";

/**
 * The reaches after a change of tissue: each is its bony part plus the tissue's ratio times the rest.
 *
 * @param reaches The reaches before, mm.
 * @param bone The bony part of each reach, mm, zero where no bony breadth is published and at most the reach.
 * @param ratio The tissue's ratio, 1 for none.
 */
export function humanNativeSiteReachesTissue(
  reaches: AutoMovieHumanNativeSiteReaches.IReaches,
  bone: AutoMovieHumanNativeSiteReaches.IReaches,
  ratio: number,
): AutoMovieHumanNativeSiteReaches.IReaches {
  humanNativeSiteReachesPositive("the tissue's ratio", ratio);
  function one(name: keyof AutoMovieHumanNativeSiteReaches.IReaches): number {
    humanNativeSiteReachesPositive("the " + name + " reach", reaches[name]);
    if (bone[name] < 0 || bone[name] > reaches[name])
      throw new Error("site reaches: the " + name + " reach's bony part must lie between zero and the reach");
    return bone[name] + ratio * (reaches[name] - bone[name]);
  }
  return {
    front: one("front"),
    back: one("back"),
    lateral: one("lateral"),
    medial: one("medial"),
  };
}

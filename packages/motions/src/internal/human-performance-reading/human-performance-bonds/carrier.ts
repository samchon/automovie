import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IBound } from "./IBound";

/**
 * The bone bound limbs hang from: the chest carries both arms, and a binding
 * with a leg hangs from the hips.
 */
export function carrier(limbs: readonly IBound[]): AutoMovieHumanoidBone {
  return limbs.every(
    (bound: IBound): boolean =>
      bound.limb === "leftArm" || bound.limb === "rightArm",
  )
    ? "chest"
    : "hips";
}

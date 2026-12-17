import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBindingLimb,
} from "@automovie/interface";

import { humanLimbCapsuleHeight } from "./humanLimbCapsuleHeight";

/**
 * Smallest height of a point over a set of capsules.
 *
 * @param p The point, metres.
 * @param limbs The capsules.
 * @returns The least height, metres; infinity for no capsule.
 */
export function humanLimbCapsuleNearest(
  p: AutoMovieVector3Tuple,
  limbs: readonly IAutoMovieHumanBindingLimb[],
): number {
  let best: number = Infinity;
  for (const limb of limbs)
    best =
    Math.min(best, humanLimbCapsuleHeight(p, limb));
  return best;
}

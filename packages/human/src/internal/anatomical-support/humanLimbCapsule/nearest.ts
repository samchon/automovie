import type { AutoMovieVector3Tuple, IAutoMovieHumanBindingLimb } from "@automovie/interface";

import { height } from "./height";

export function nearest(
  p: AutoMovieVector3Tuple,
  limbs: readonly IAutoMovieHumanBindingLimb[],
): number {
  let best: number = Infinity;
  for (const limb of limbs) best = Math.min(best, height(p, limb));
  return best;
}

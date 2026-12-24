import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

/**
 * Height of a crown over its neck that wear has left, millimetres.
 *
 * Own: a tooth worn down to the gum keeps a twentieth of its crown, so that its
 * root ends in a face and not in a point.
 */
export function humanCrownReach(
  { height, wear = 0 }: Pick<IAutoMovieHumanMouthPrior.ITooth, "height" | "wear">,
): number {
  return Math.max(height - wear, height / 20);
}

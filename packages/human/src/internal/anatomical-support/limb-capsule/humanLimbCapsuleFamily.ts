import type { IAutoMovieHumanBindingLimb } from "@automovie/interface";

/**
 * A limb and every limb below it.
 *
 * @returns The limb first, then its descendants depth first.
 */
export function humanLimbCapsuleFamily(
  limb: IAutoMovieHumanBindingLimb,
): IAutoMovieHumanBindingLimb[] {
  return [limb, ...limb.kids.flatMap(humanLimbCapsuleFamily)];
}

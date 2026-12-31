import type { IQuadrupedProportionsLengths } from "./IQuadrupedProportionsLengths";

/**
 * The horse's segment lengths, as fractions of the height at the withers. A
 * horse has both limbs, so its `fore` and `hind` are always present.
 */
export const HORSE_LENGTHS: Readonly<
  Required<Omit<IQuadrupedProportionsLengths, "breast">>
> = {
  fore: [0.189, 0.236, 0.173, 0.114],
  hind: [0.221, 0.237, 0.227, 0.113],
  trunk: 0.813,
};

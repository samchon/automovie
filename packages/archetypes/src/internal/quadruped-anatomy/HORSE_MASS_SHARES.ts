import type { IQuadrupedProportionsMassShares } from "./IQuadrupedProportionsMassShares";

/** The horse's segment mass shares, percent of body mass. */
export const HORSE_MASS_SHARES: Readonly<IQuadrupedProportionsMassShares> = {
  trunk: 59.5,
  neck: 7,
  head: 4.4,
  tail: 0.1,
  fore: [4.6, 0.9, 0.3, 0.3],
  hind: [6.9, 1, 0.4, 0.3],
};

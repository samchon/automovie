import type { IAtmEstimates } from "./IAtmEstimates";

/**
 * The construction values no source read gives, each an estimate no act reads
 * and no band declares: `shelf`, an ATM shelf's thickness in metres; `aspect`,
 * the screen's width over its height, 4:3, the shape of a 1024 × 768 panel,
 * since NCR's guide gives the diagonal and no aspect.
 */
export const ATM_ESTIMATES: Readonly<IAtmEstimates> = {
  shelf: 0.03,
  aspect: 4 / 3,
};

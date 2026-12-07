import type { IFoalGrowthEnds } from "./IFoalGrowthEnds";

/**
 * Distal limb length over mature length: an authored, provisional 0.85 at
 * birth, and 1 / 1.06 at weaning (Anderson and McIlwraith 2004: 5 to 7% more
 * growth from weaning to three years, the middle taken).
 */
export const FOAL_GROWTH_DISTAL: Readonly<IFoalGrowthEnds> = {
  birth: 0.85,
  weaning: 1 / 1.06,
};

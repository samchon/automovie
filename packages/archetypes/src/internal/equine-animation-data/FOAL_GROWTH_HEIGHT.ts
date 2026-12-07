import type { IFoalGrowthEnds } from "./IFoalGrowthEnds";

/**
 * Withers height over mature height at birth, about 60% (Horse & Hound, a
 * secondary estimate), and at weaning, 84% at six months (Lawrence 2003, as
 * Kentucky Equine Research reports it).
 */
export const FOAL_GROWTH_HEIGHT: Readonly<IFoalGrowthEnds> = {
  birth: 0.6,
  weaning: 0.84,
};

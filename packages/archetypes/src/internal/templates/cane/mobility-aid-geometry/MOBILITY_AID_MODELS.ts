import type { IMobilityAidInputs } from "./IMobilityAidInputs";

/**
 * Walkers by mass.
 *
 * @reference [Drive Medical, deluxe folding walker, two button](https://shop.drivemedical.com/us/en/products/mobility/walkers/push-button/deluxe-folding-walker-two-button-with-5-wheels/p/10210-1/downloadPdf):
 *   the weights of the adult 10210-1 and the junior 10211-4ASM, read in the order
 *   of the sheet's item rows.
 */
export const MOBILITY_AID_MODELS = {
  walker: {
    adult: { mass: 3.401942775 }, // 7.5 lb
    junior: { mass: 3.17514659 }, // 7 lb
  },
} satisfies Readonly<
  { walker: Readonly<Record<string, IMobilityAidInputs.Figures>>; }
>;

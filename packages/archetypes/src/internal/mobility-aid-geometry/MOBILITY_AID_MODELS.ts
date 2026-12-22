import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";

/**
 * Walkers by mass.
 *
 * @reference Drive Medical, deluxe folding walker, two button,
 *   https://shop.drivemedical.com/us/en/products/mobility/walkers/push-button/deluxe-folding-walker-two-button-with-5-wheels/p/10210-1/downloadPdf:
 *   the weights of the adult 10210-1 and the junior 10211-4ASM, read in the
 *   order of the sheet's item rows.
 */
export const MOBILITY_AID_MODELS: Readonly<{
  walker: Readonly<
    Record<
      AutoMovieArchetypeMobilityAid.Model,
      AutoMovieArchetypeMobilityAid.Figures
    >
  >;
}> = {
  walker: {
    adult: { mass: 7.5 * AutoMovieArchetypeUnits.POUND },
    junior: { mass: 7 * AutoMovieArchetypeUnits.POUND },
  },
};

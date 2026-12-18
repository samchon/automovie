import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";

/**
 * Each kind's models whole, the default first: the adult walker 7.5 lb and
 * the junior 7 lb, the sheet's weights in the order of its item rows
 * (https://shop.drivemedical.com/us/en/products/mobility/walkers/push-button/deluxe-folding-walker-two-button-with-5-wheels/p/10210-1/downloadPdf).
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

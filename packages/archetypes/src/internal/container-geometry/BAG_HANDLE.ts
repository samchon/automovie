import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/**
 * The Revised NIOSH Lifting Equation's optimal handle's length and clearance,
 * metres, applied to a suitcase's, a briefcase's, a toolbox's, a duffel's and
 * a handbag's handle (Applications Manual, NIOSH 94-110, Table 6 note 1, p.
 * 30, https://stacks.cdc.gov/view/cdc/209665/cdc_209665_DS1.pdf): at least
 * 11.5 cm long, 5 cm clear of the top.
 */
export const BAG_HANDLE: Readonly<AutoMovieArchetypeBag.IHandle> = {
  length: 0.115,
  clearance: 0.05,
};

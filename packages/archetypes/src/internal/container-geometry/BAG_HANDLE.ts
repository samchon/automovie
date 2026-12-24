import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/**
 * The length and clearance of a carrying handle, metres, for a suitcase, a
 * briefcase, a toolbox, a duffel and a handbag.
 *
 * @reference Applications Manual for the Revised NIOSH Lifting Equation, NIOSH
 *   94-110, Table 6 note 1, p. 30,
 *   https://stacks.cdc.gov/view/cdc/209665/cdc_209665_DS1.pdf: the optimal
 *   handle's least length, 11.5 cm, and its 5 cm clearance.
 */
export const BAG_HANDLE: Readonly<AutoMovieArchetypeBag.IHandle> = {
  length: 0.115,
  clearance: 0.05,
};

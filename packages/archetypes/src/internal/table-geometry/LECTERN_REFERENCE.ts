import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * The sizes a lectern has until its author states others. Both boards'
 * thicknesses are estimated.
 *
 * @reference Safco, 8915 lectern specification sheet,
 *   https://argo.webstaurantstore.com/documents/specsheets/328saf8915mh_specs.pdf:
 *   46 in high, its reading surface 23 in wide and 15 3/4 in deep at a slope of
 *   15 degrees.
 */
export const LECTERN_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeLectern.Dimension, number>>
> = {
  width: 23 * INCH,
  depth: 15.75 * INCH,
  height: 46 * INCH,
  slope: 15,
  slab: 0.02,
  panel: 0.018,
};

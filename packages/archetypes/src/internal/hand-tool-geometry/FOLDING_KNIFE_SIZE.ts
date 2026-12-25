import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";

/**
 * Estimated size of a pocket folding knife whose author states none, metres and
 * kilograms.
 *
 * The handle is the closed blade's length and a bolster.
 */
export const FOLDING_KNIFE_SIZE: Readonly<AutoMovieArchetypeFoldingKnife.ISize> = {
  blade: 3 * AutoMovieArchetypeUnits.INCH,
  handle: 3 * AutoMovieArchetypeUnits.INCH + 0.025,
  width: 0.022,
  thickness: 0.012,
  bladeThickness: 0.002,
  setback: 0.008,
  stud: 0.012,
  studRadius: 0.002,
  mass: 0.09,
};

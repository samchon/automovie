import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * What a load adds, kilograms: a full magazine, the loaded mass less the mass
 * with an empty magazine, GLOCK G17 Gen5 (945 less 708 g) and G19 Gen5 (855
 * less 670 g); a revolver's five rounds, Gun Tests' Single Action Army loaded
 * at 46.02 oz less its 40.8 oz; a flintlock's ball and charge, the Graz
 * pistol's 14.45 g and 5.00 g, borrowed.
 */
export const HANDGUN_AMMUNITION: Readonly<
  Record<AutoMovieArchetypeHandgun.Frame, IAutoMovieModelDeclaration.IArithmetic<never>>
> = {
  fullSize: difference<never>(0.945, 0.708),
  compact: difference<never>(0.855, 0.67),
  revolver: scaled<never>(difference<never>(46.02, 40.8), AutoMovieArchetypeUnits.OUNCE),
  flintlock: sum<never>(0.01445, 0.005),
};

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/**
 * What a load adds, kilograms: a full magazine, the loaded mass less the mass
 * with an empty magazine, GLOCK G17 Gen5 (945 less 708 g) and G19 Gen5 (855
 * less 670 g); a revolver's five rounds, Gun Tests' Single Action Army loaded
 * at 46.02 oz less its 40.8 oz; a flintlock's ball and charge, the Graz
 * pistol's 14.45 g and 5.00 g, borrowed.
 */
export const HANDGUN_AMMUNITION: Readonly<
  Record<AutoMovieArchetypeHandgun.Frame, number>
> = {
  fullSize: 0.237,
  compact: 0.185,
  revolver: (46.02 - 40.8) * AutoMovieArchetypeUnits.OUNCE,
  flintlock: 0.01445 + 0.005,
};

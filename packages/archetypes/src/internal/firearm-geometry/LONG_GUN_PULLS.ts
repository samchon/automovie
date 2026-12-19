import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { ILongGunPulls } from "./ILongGunPulls";

/**
 * The two pulls read on the gun pages here, which a gun whose pull no record
 * gives borrows.
 */
export const LONG_GUN_PULLS: Readonly<ILongGunPulls> = {
  shotgun: 13.87 * AutoMovieArchetypeUnits.INCH,
  lever: 13.38 * AutoMovieArchetypeUnits.INCH,
};

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import type { ILongGunBandsDataPulls } from "./ILongGunBandsDataPulls";

/**
 * The two pulls read on the gun pages here, which a gun whose pull no record
 * gives borrows.
 */
export const LONG_GUN_BANDS_DATA_PULLS: Readonly<ILongGunBandsDataPulls> = {
  shotgun: 13.87 * AutoMovieArchetypeUnits.INCH,
  lever: 13.38 * AutoMovieArchetypeUnits.INCH,
};
